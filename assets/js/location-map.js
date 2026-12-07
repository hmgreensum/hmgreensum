(() => {
  const container = document.getElementById("naver-map");
  const status = document.getElementById("naver-map-status");
  if (!container || !status) return;
  const shell = container.closest(".naver-map-shell") || container;
  let started = false;
  let map;
  let timer;
  const placeName = "그린섬미술학원 부산화명캠퍼스";
  const webMapUrl = "https://map.naver.com/p/search/" + encodeURIComponent("그린섬미술학원 화명");
  const appMapUrl = "nmap://place?lat=35.235409047745&lng=129.01077084495&name=" +
    encodeURIComponent(placeName) + "&appname=" + encodeURIComponent("https://hmgreensum.github.io/hmgreensum/");
  const isAndroid = /Android/i.test(navigator.userAgent);
  const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (/Macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  let cancelAppFallback = () => {};

  function openNaverMap() {
    cancelAppFallback();
    if (isAndroid) {
      window.location.assign(appMapUrl.replace("nmap://", "intent://") +
        "#Intent;scheme=nmap;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;" +
        "package=com.nhn.android.nmap;S.browser_fallback_url=" + encodeURIComponent(webMapUrl) + ";end");
    } else if (isIOS) {
      // Cancel the web fallback as soon as the user leaves for the map app.
      const cleanup = () => {
        clearTimeout(fallbackTimer);
        document.removeEventListener("visibilitychange", onVisibilityChange);
        window.removeEventListener("pagehide", cleanup);
      };
      const onVisibilityChange = () => {
        if (document.hidden) cleanup();
      };
      const fallbackTimer = setTimeout(() => {
        cleanup();
        if (!document.hidden) window.location.assign(webMapUrl);
      }, 1800);
      cancelAppFallback = cleanup;
      document.addEventListener("visibilitychange", onVisibilityChange);
      window.addEventListener("pagehide", cleanup, { once: true });
      window.location.assign(appMapUrl);
    } else {
      window.open(webMapUrl, "_blank", "noopener,noreferrer");
    }
  }

  function showError() {
    clearTimeout(timer);
    status.hidden = false;
    status.textContent = "지도를 불러오지 못했습니다. 아래 네이버 지도 버튼에서 위치를 확인해 주세요.";
  }

  window.navermap_authFailure = showError;
  function initializeMap() {
    if (map) return;
    clearTimeout(timer);
    try {
      const maps = window.naver.maps;
      // 범서미라클, 부산광역시 북구 화명신도시로 127.
      const position = new maps.LatLng(35.235409047745, 129.01077084495);
      map = new maps.Map(container, {
        center: position,
        zoom: 17,
        zoomControl: true,
        zoomControlOptions: { position: maps.Position.TOP_RIGHT },
        scrollWheel: false,
        draggable: !matchMedia("(pointer: coarse)").matches,
        pinchZoom: true,
      });
      const marker = new maps.Marker({ map, position, title: placeName, clickable: true });
      maps.Event.addListener(marker, "click", openNaverMap);
      const placeLink = document.createElement("a");
      placeLink.className = "map-place-label map-place-link";
      placeLink.href = webMapUrl;
      placeLink.target = "_blank";
      placeLink.rel = "noopener noreferrer";
      placeLink.setAttribute("aria-label", placeName + " 네이버 지도에서 보기");
      placeLink.innerHTML = "<strong>그린섬미술학원 부산화명캠퍼스</strong><br>범서미라클 10층 1002호";
      placeLink.addEventListener("click", (event) => {
        event.stopPropagation();
        if (isAndroid || isIOS) {
          event.preventDefault();
          openNaverMap();
        }
      });
      const info = new maps.InfoWindow({
        content: placeLink,
        borderWidth: 1,
        borderColor: "#ddd",
        backgroundColor: "#fff",
        disableAnchor: true,
        pixelOffset: new maps.Point(0, -40),
      });
      info.open(map, position);
      status.hidden = true;
      // The SDK writes pixel dimensions to the map container. Observe the
      // responsive shell so those inline sizes follow viewport changes.
      new ResizeObserver(() => {
        const { width, height } = shell.getBoundingClientRect();
        if (width && height) {
          map.setSize(new maps.Size(width, height));
          map.setCenter(position);
        }
      }).observe(shell);
    } catch (error) {
      showError();
      console.error("Naver map initialization failed", error);
    }
  }

  function loadMap() {
    if (started) return;
    started = true;
    const script = document.createElement("script");
    script.src = "https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=1is45gbc2j";
    script.async = true;
    // The SDK exports naver.maps after its internal callback can run.
    // The load event waits until the complete SDK has been evaluated.
    script.onload = initializeMap;
    script.onerror = showError;
    timer = setTimeout(showError, 20000);
    document.head.append(script);
  }

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer.disconnect();
        loadMap();
      }
    }, { rootMargin: "400px" });
    observer.observe(container);
  } else {
    loadMap();
  }
})();
