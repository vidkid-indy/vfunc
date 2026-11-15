// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend.boards;

import java.util.regex.Pattern;
import org.owasp.html.HtmlPolicyBuilder;
import org.owasp.html.PolicyFactory;

/**
 * Cleans the HTML a user wrote in the editor, with an allow list, before it is stored. The same list as the
 * front end (js/common/sanitize.js), which cleans again before it shows anything: plain formatting stays;
 * no script, style, class, id, event attribute, form, frame, SVG or MathML; a link is http, https or mailto;
 * a picture is a pasted bitmap (a data: address). Text inside the dropped elements goes with them.
 */
public final class HtmlCleaner {

    /** A link: a web or mail address, or a relative one. Never data:, javascript: or vbscript:. */
    private static final Pattern HREF = Pattern.compile("^(?i)(https?://|mailto:|/|#|\\.{1,2}/|[^:]*$).*", Pattern.DOTALL);

    /**
     * A picture: a pasted bitmap only (never an SVG, never text/html, never an http(s) address: the page's CSP is
     * img-src 'self' data:, so a picture from elsewhere could not be shown, and it would tell its server who reads the post).
     */
    private static final Pattern IMG_SRC = Pattern.compile(
            "^(?i)data:image/(png|jpeg|gif|webp);base64,[A-Za-z0-9+/=\\s]+$");

    private static final Pattern NUMBER = Pattern.compile("^[0-9]{1,5}%?$");

    private static final PolicyFactory POLICY = new HtmlPolicyBuilder()
            .allowElements("p", "br", "strong", "b", "em", "i", "u", "s", "strike", "del", "sub", "sup", "span", "div",
                    "h1", "h2", "h3", "h4", "h5", "h6", "ul", "ol", "li", "blockquote", "pre", "code", "hr",
                    "table", "thead", "tbody", "tfoot", "tr", "th", "td", "caption", "a", "img", "figure", "figcaption")
            .allowUrlProtocols("http", "https", "mailto", "data") // data: only where a pattern below allows it
            .allowAttributes("href").matching(HREF).onElements("a")
            .allowAttributes("title").onElements("a", "img")
            .allowAttributes("src").matching(IMG_SRC).onElements("img")
            .allowAttributes("alt").onElements("img")
            .allowAttributes("width", "height").matching(NUMBER).onElements("img")
            .allowAttributes("colspan", "rowspan").matching(NUMBER).onElements("td", "th")
            .requireRelsOnLinks("noopener", "noreferrer", "nofollow")
            .disallowTextIn("script", "style", "iframe", "object", "embed", "form", "input", "button", "textarea",
                    "select", "link", "meta", "base", "svg", "math", "template", "noscript", "title", "head")
            .toFactory();

    private HtmlCleaner() {
    }

    public static String clean(String html) {
        if (html == null) {
            return "";
        }
        // A picture whose address was refused has nothing to show: drop it (the output of the sanitizer is well formed).
        return POLICY.sanitize(html).replaceAll("<img(?![^>]*\\ssrc=)[^>]*>", "");
    }

    /** The text of cleaned HTML without its tags (is there anything to read?). */
    public static boolean hasContent(String cleaned) {
        return !cleaned.replaceAll("<[^>]*>", "").replace("&nbsp;", " ").replace("&#160;", " ").replace((char) 160, ' ').isBlank()
                || cleaned.contains("<img");
    }
}
