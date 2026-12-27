import { lazy, useState, type ComponentType, type ElementType } from "react";

/** A route page loaded on demand that can also be loaded ahead of its first render. */
export interface LazyPage {
  (): JSX.Element;
  preload: () => Promise<void>;
}

/**
 * React.lazy with a preload. Once a page's code is loaded, new mounts render it directly instead of
 * going through the Suspense spinner, so a pre-rendered page is not replaced by a spinner while the
 * app starts. The choice is made once per mount, so a mounted page never remounts.
 */
export function lazyPage(load: () => Promise<{ default: ComponentType }>): LazyPage {
  let loaded: ElementType | null = null;
  const remember = () => load().then((module) => {
    loaded = module.default;
    return module;
  });
  const Lazy = lazy(remember);
  const Page = () => {
    const [Component] = useState<ElementType>(() => loaded ?? Lazy);
    return <Component />;
  };
  return Object.assign(Page, { preload: () => remember().then(() => undefined) });
}
