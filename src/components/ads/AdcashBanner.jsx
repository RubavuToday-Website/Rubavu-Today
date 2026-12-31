import React, { useEffect, useRef } from "react";

const AdcashBanner = () => {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;

    if (!container || container.dataset.initialized === "true") {
      return;
    }

    let attempts = 0;
    let timer;

    const updateSpacing = () => {
      const frames = Array.from(container.querySelectorAll("iframe"));
      const visible = frames.some((frame) => {
        const rect = frame.getBoundingClientRect();
        const src = frame.getAttribute("src") || "";
        return src !== "" && src !== "about:blank" && rect.width > 1 && rect.height > 1;
      });
      container.parentElement.classList.toggle("my-8", visible);
    };

    const observer = new MutationObserver(updateSpacing);

    observer.observe(container, {
      childList: true,
      subtree: true,
      attributes: true,
    });

    window.addEventListener("resize", updateSpacing);

    const initializeBanner = () => {
      if (!container.isConnected) {
        window.clearInterval(timer);
        return;
      }

      if (window.aclib && typeof window.aclib.runBanner === "function") {
        window.clearInterval(timer);
        container.dataset.initialized = "true";

        const wrapper = document.createElement("div");
        const script = document.createElement("script");

        script.type = "text/javascript";
        script.textContent = "aclib.runBanner({ zoneId: '12611942' });";

        wrapper.appendChild(script);
        container.appendChild(wrapper);
        return;
      }

      attempts += 1;

      if (attempts >= 40) {
        window.clearInterval(timer);
      }
    };

    timer = window.setInterval(initializeBanner, 250);
    initializeBanner();
    updateSpacing();

    return () => {
      window.clearInterval(timer);
      observer.disconnect();
      window.removeEventListener("resize", updateSpacing);
    };
  }, []);

  return (
    <div
      id="rubavu-today-adcash-banner"
      className="flex w-full justify-center clear-both"
    >
      <div
        ref={containerRef}
        className="w-[300px] max-w-full overflow-hidden"
      />
    </div>
  );
};

export default AdcashBanner;