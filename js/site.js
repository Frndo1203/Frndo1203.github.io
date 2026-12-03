/* Site behaviour: the page is static markup (scripts/build.mjs). Only the mobile menu needs JS here;
   the hero and the project diagrams have their own scripts. */
(function () {
  var $ = function (id) { return document.getElementById(id); };

  /* mobile menu */
  var header = document.querySelector(".site-header");
  var menuBtn = document.querySelector(".menu-btn");
  if (header && menuBtn) {
    menuBtn.setAttribute("aria-expanded", "false");
    menuBtn.setAttribute("aria-controls", "nav");
    function setOpen(open) {
      var was = header.classList.contains("is-open");
      header.classList.toggle("is-open", open);
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
      menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      if (open) {
        var first = $("nav").querySelector("a");
        if (first) first.focus();
      } else if (was) {
        menuBtn.focus();
      }
    }
    menuBtn.addEventListener("click", function () {
      setOpen(!header.classList.contains("is-open"));
    });
    $("nav").addEventListener("click", function (e) {
      if (e.target.closest("a")) {
        header.classList.remove("is-open");
        menuBtn.setAttribute("aria-expanded", "false");
        menuBtn.setAttribute("aria-label", "Open menu");
      }
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && header.classList.contains("is-open")) setOpen(false);
    });
  }
})();
