(() => {
  const container = document.getElementById("naver-map");
  const status = document.getElementById("naver-map-status");
  if (!container || !status) return;
  let started = false;
  let map;
  let timer;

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
      new maps.Marker({ map, position, title: "그린섬미술학원 부산화명캠퍼스" });
      const info = new maps.InfoWindow({
        content: '<div class="map-place-label"><strong>그린섬미술학원 부산화명캠퍼스</strong><br>범서미라클 10층 1002호</div>',
        borderWidth: 1,
        borderColor: "#ddd",
        backgroundColor: "#fff",
        disableAnchor: true,
        pixelOffset: new maps.Point(0, -40),
      });
      info.open(map, position);
      status.hidden = true;
      new ResizeObserver(() => {
        const { width, height } = container.getBoundingClientRect();
        if (width && height) {
          map.setSize(new maps.Size(width, height));
          map.setCenter(position);
        }
      }).observe(container);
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
