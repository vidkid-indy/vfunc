// SPDX-License-Identifier: Apache-2.0
//
// HTML written in the editor is the user's text: it is cleaned with an allow list before it is
// stored (the server's job) and again before it is shown (the screen does not trust what is stored).
// Only plain formatting stays: no script, no style, no class, no event attribute, no form, no frame.
// A real backend must do its own cleaning with a library of its language; this one is the mock's.

const KEEP = 'p br strong b em i u s strike del sub sup span div h1 h2 h3 h4 h5 h6 ul ol li blockquote pre code hr table thead tbody tfoot tr th td caption a img figure figcaption'.split(' ');
const DROP = 'script style iframe object embed form input button textarea select link meta base svg math template noscript'.split(' ');
const ATTRS = {
  a: ['href', 'title'],
  img: ['src', 'alt', 'title', 'width', 'height'],
  td: ['colspan', 'rowspan'],
  th: ['colspan', 'rowspan']
};

// Elements are made in the parsed (inert) document: an image made in the page would start loading.
function clean(node, out, doc) {
  Array.prototype.slice.call(node.childNodes).forEach((child) => {
    if (child.nodeType === 3) { // text
      out.appendChild(doc.createTextNode(child.nodeValue));
      return;
    }
    if (child.nodeType !== 1) return; // comments and the rest are dropped
    const tag = child.tagName.toLowerCase();
    if (DROP.indexOf(tag) >= 0) return;
    if (KEEP.indexOf(tag) < 0) { clean(child, out, doc); return; } // unknown tag: keep its content only
    const copy = doc.createElement(tag);
    (ATTRS[tag] || []).forEach((name) => {
      const value = child.getAttribute(name);
      if (value == null) return;
      if (name === 'href' || name === 'src') {
        // A picture pasted into the editor is a data: address: bitmaps only (never SVG, never text/html).
        const picture = tag === 'img' && /^data:image\/(png|jpeg|gif|webp);base64,[A-Za-z0-9+/=\s]+$/.test(value);
        // (an http(s) picture is dropped too: the page's CSP is img-src 'self' data:, so it could not be shown anyway)
        if (tag === 'img' && !picture) return;
        const url = picture ? value : vf.safeUrl(value);
        if (!url || url === '#') return; // vf.safeUrl answers "#" for an address it refuses
        copy.setAttribute(name, url);
      } else {
        copy.setAttribute(name, value);
      }
    });
    if (tag === 'a') {
      copy.setAttribute('rel', 'noopener noreferrer nofollow');
      copy.setAttribute('target', '_blank');
    }
    if (tag === 'img' && !copy.getAttribute('src')) return;
    clean(child, copy, doc);
    out.appendChild(copy);
  });
}

/** @param {*} html - what the editor gave @returns {string} the cleaned HTML */
export function cleanHtml(html) {
  const doc = new DOMParser().parseFromString('<body>' + String(html == null ? '' : html) + '</body>', 'text/html');
  const holder = doc.createElement('div');
  clean(doc.body, holder, doc);
  return holder.innerHTML;
}

/** The cleaned HTML as markup vf.html takes as is: for the places that show what a user wrote. */
export function richHtml(html) {
  // The text goes through cleanHtml (an allow list) right above: nothing else of the user's reaches the page.
  return vf.unsafeHtml(cleanHtml(html));
}

/** Plain text for a list or a summary: the tags are gone. */
export function plainText(html) {
  const doc = new DOMParser().parseFromString('<body>' + String(html == null ? '' : html) + '</body>', 'text/html');
  return (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
}
