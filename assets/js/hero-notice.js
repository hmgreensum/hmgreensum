(() => {
  const notice = document.querySelector(".notice");
  if (!notice) return;

  function syncNotice() {
    notice.inert = window.scrollY <= 8;
  }

  syncNotice();
  window.addEventListener("scroll", syncNotice, { passive: true });
  window.addEventListener("pageshow", syncNotice);
  notice.classList.add("notice-on-scroll");
})();
