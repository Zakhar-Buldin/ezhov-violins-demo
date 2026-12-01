// Preserve links to the sold archive from the previous WordPress site.
const soldArchive = document.querySelector('[data-sold-archive]');
if (soldArchive && new URLSearchParams(location.search).has('sold')) {
  location.replace(soldArchive.href);
}
