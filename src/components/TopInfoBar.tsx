import { Phone, Mail, MapPin, MessageSquare } from "lucide-react";
import { Facebook, Instagram } from "lucide-react";

const TopInfoBar = () => {
  return (
    <div className="bg-charcoal text-primary-foreground py-1 sm:py-2 text-sm">
      <div className="container-custom">
        <div className="flex flex-row items-center justify-center gap-2 sm:gap-6">
          <div className="flex flex-nowrap sm:flex-wrap items-center justify-center gap-2 sm:gap-4 md:gap-6">
            <a
              href="tel:2093234169"
              aria-label="Call (209) 323 4169"
              className="flex items-center justify-center gap-2 min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 hover:text-cyan transition-colors"
            >
              <Phone className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Call (209) 323 4169</span>
            </a>
            <a
              href="sms:9162088097"
              aria-label="Text (916) 208 8097"
              className="flex items-center justify-center gap-2 min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 hover:text-cyan transition-colors"
            >
              <MessageSquare className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Text (916) 208 8097</span>
            </a>
            <a
              href="mailto:info@healthstaracademy.org"
              aria-label="Email info@healthstaracademy.org"
              className="flex items-center justify-center gap-2 min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 hover:text-cyan transition-colors"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Mail className="h-4 w-4" aria-hidden="true" />
              <span className="hidden md:inline">info@healthstaracademy.org</span>
              <span className="hidden sm:inline md:hidden">Email Us</span>
            </a>
            <div className="hidden lg:flex items-center gap-2">
              <MapPin className="h-4 w-4" aria-hidden="true" />
              <span>5250 Claremont Ave, Suite 127, Stockton, CA</span>
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-4">
            <a
              href="https://www.facebook.com/healthstaracademy"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-cyan transition-colors"
              aria-label="Health Star Academy on Facebook"
            >
              <Facebook className="h-4 w-4" aria-hidden="true" />
            </a>
            <a
              href="https://www.instagram.com/healthstaracademy"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-cyan transition-colors"
              aria-label="Health Star Academy on Instagram"
            >
              <Instagram className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TopInfoBar;
