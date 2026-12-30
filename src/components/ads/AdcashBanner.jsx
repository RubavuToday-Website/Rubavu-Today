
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

    return () => window.clearInterval(timer);
  }, []);

  return (
    <div
      id="rubavu-today-adcash-banner"
      className="my-8 flex w-full justify-center clear-both"
    >
      <div
        ref={containerRef}
        className="min-h-[250px] w-[300px] max-w-full overflow-hidden"
      />
    </div>
  );
};

export default AdcashBanner;
