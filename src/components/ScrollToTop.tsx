import { useEffect, useLayoutEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

const ScrollToTop = () => {
  const { pathname } = useLocation();
  const firstPath = useRef(pathname);

  // Entrance animations are off only on the pre-rendered page the visitor landed on (see main.tsx).
  useLayoutEffect(() => {
    if (pathname !== firstPath.current) document.documentElement.classList.remove("prerendered");
  }, [pathname]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [pathname]);

  return null;
};

export default ScrollToTop;

