import { readFileSync } from 'node:fs';
import { transpileModule, ModuleKind } from 'typescript';
import { describe, it, expect } from 'vitest';
import { generateHhaEmail } from '../../../supabase/functions/send-enrollment-email/hha-email';

// Execute the existing pure functions without importing Deno handlers or making requests.
function loadFunction<T>(file: string, start: string, name: string): T {
  const source = readFileSync(file, 'utf8');
  const isolated = source.slice(source.indexOf(start), source.indexOf('Deno.serve('));
  const { outputText } = transpileModule(isolated, { compilerOptions: { module: ModuleKind.CommonJS } });
  return new Function(`${outputText}\nreturn ${name};`)() as T;
}

const qualifyStudent = loadFunction<(data: Record<string, unknown>) => {
  status: string; notes: string; needsExam: boolean; needsConsent: boolean;
}>('supabase/functions/enrollment-webhook/index.ts', 'function qualifyStudent(', 'qualifyStudent');
const generateEmail = loadFunction<(data: Record<string, unknown>) => { subject: string; html: string }>(
  'supabase/functions/send-enrollment-email/index.ts', 'function esc(', 'generateEmail',
);

const applicant = {
  date_of_birth: '2009-12-07', // Age 17 on the owner's rule date.
  is_over_18: false, has_diploma: false, has_valid_id: true, has_ssn: true,
  can_pass_background: true, has_health_proof: true, can_pay_fee: true,
};
const notification = {
  email_type: 'admin_notification', student_name: 'Test Applicant', student_email: 'test@example.com',
  needs_entrance_exam: true, needs_parent_consent: true,
  qualification_notes: 'Needs entrance exam (no diploma); Needs parent consent (under 18)',
};

describe('CNA owner admissions rules', () => {
  it('qualifies a 17 year old without a diploma who has all required documents and clearance', () => {
    expect(qualifyStudent(applicant)).toMatchObject({ status: 'qualified', needsExam: true, needsConsent: true });
  });
  for (const key of ['has_valid_id', 'has_ssn', 'can_pass_background', 'has_health_proof']) {
    it(`disqualifies when ${key} is missing`, () => {
      expect(qualifyStudent({ ...applicant, [key]: false }).status).toBe('disqualified');
    });
  }
  it('uses explicit qualified status even if legacy notes mention a disqualifier', () => {
    expect(generateEmail({ ...notification, qualification_status: 'qualified', qualification_notes: 'Missing valid government ID' }).subject).toContain('Qualified');
  });
  it('uses explicit disqualified status even without notes', () => {
    expect(generateEmail({ ...notification, qualification_status: 'disqualified', qualification_notes: '' }).subject).toContain('Disqualified');
  });
  it('does not disqualify legacy exam and parental consent notes', () => {
    expect(generateEmail(notification).subject).toContain('Qualified');
  });
  for (const notes of ['Missing valid government ID', 'Missing Social Security Card', 'Cannot pass background check', 'Missing proof of good health']) {
    it(`recognizes the legacy real disqualifier: ${notes}`, () => {
      expect(generateEmail({ ...notification, qualification_notes: notes }).subject).toContain('Disqualified');
    });
  }
});

describe('HHA admin qualification status', () => {
  it('keeps exam and consent requirements qualified when status is omitted', () => {
    expect(generateHhaEmail(notification).subject).toContain('Qualified');
  });
  it('honors explicit qualified status', () => {
    expect(generateHhaEmail({ ...notification, qualification_status: 'qualified' }).subject).toContain('Qualified');
  });
  it('honors explicit disqualified status', () => {
    expect(generateHhaEmail({ ...notification, qualification_status: 'disqualified' }).subject).toContain('Disqualified');
  });
  it('recognizes a missing HHA requirement without status', () => {
    expect(generateHhaEmail({ ...notification, qualification_notes: 'Missing physical government issued ID card' }).subject).toContain('Disqualified');
  });
});