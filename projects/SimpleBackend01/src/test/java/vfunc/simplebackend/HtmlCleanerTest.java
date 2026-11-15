// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;
import org.junit.jupiter.api.Test;
import vfunc.simplebackend.boards.HtmlCleaner;

/** The server-side cleaning of the HTML of the posts, tried with the usual attack values. */
class HtmlCleanerTest {

    /** What may never be in cleaned HTML, in any letter case. */
    private static final List<String> FORBIDDEN = List.of(
            "<script", "</script", "onerror", "onload", "onclick", "onmouseover", "onfocus", "ontoggle", "javascript:", "vbscript:",
            "<svg", "<iframe", "<style", "style=", "<object", "<embed", "<form", "<input", "<math", "<link", "<meta", "<base",
            "srcdoc", "data:text", "data:image/svg", "data:application", "&lt;script", "expression(", "<template", "<noscript");

    private static final List<String> ATTACKS = List.of(
            "<script>alert(1)</script>",
            "<SCRIPT SRC=//evil.example/x.js></SCRIPT>",
            "<img src=x onerror=alert(1)>",
            "<IMG SRC=\"javascript:alert('XSS');\">",
            "<img src=\"  javascript:alert(1)\">",
            "<a href=\"javascript:alert(1)\">x</a>",
            "<a href=\"jav&#x09;ascript:alert(1)\">x</a>",
            "<a href=\"&#106;avascript:alert(1)\">x</a>",
            "<a href=\"JaVaScRiPt:alert(1)\">x</a>",
            "<a href=\"vbscript:msgbox(1)\">x</a>",
            "<a href=\"data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==\">x</a>",
            "<a href=\"data:image/png;base64,AAAA\">a picture is not a link target</a>",
            "<svg onload=alert(1)>",
            "<svg><script>alert(1)</script></svg>",
            "<math><mtext><table><mglyph><style><!--</style><img title=\"--&gt;&lt;img src=1 onerror=alert(1)&gt;\">",
            "<noscript><p title=\"</noscript><img src=x onerror=alert(1)>\">",
            "<iframe src=\"https://evil.example\"></iframe>",
            "<iframe srcdoc=\"<script>alert(1)</script>\"></iframe>",
            "<object data=\"x.swf\"></object><embed src=\"x.swf\">",
            "<form action=\"https://evil.example\"><input name=password><button>go</button></form>",
            "<style>body{background:url(javascript:alert(1))}</style>",
            "<p style=\"background:url(javascript:alert(1))\">x</p>",
            "<div style=\"width:expression(alert(1))\">x</div>",
            "<body onload=alert(1)>",
            "<details open ontoggle=alert(1)>x</details>",
            "<input autofocus onfocus=alert(1)>",
            "<video><source onerror=alert(1)></video>",
            "<link rel=stylesheet href=https://evil.example/x.css>",
            "<meta http-equiv=refresh content=\"0;url=javascript:alert(1)\">",
            "<base href=\"https://evil.example/\">",
            "<img src=\"data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9YWxlcnQoMSk+\">",
            "<img src=\"data:text/html;base64,PHNjcmlwdD4=\">",
            "<<script>script>alert(1)<</script>/script>",
            "<scr<script>ipt>alert(1)</scr</script>ipt>",
            "<img src=\"x\" onerror=\"alert(1)\" / onload=alert(2)>",
            "<a href=\"https://example.test/\" onclick=\"alert(1)\" target=\"_top\">x</a>",
            "<textarea><script>alert(1)</script></textarea>",
            "<template><script>alert(1)</script></template>",
            "<p title=\"x\" id=\"a\" class=\"b\" name=\"c\">attributes that are not on the list</p>");

    /** Reads numeric entities back (a server may write @ = + as &#64; &#61; &#43;). */
    private static String decode(String text) {
        java.util.regex.Matcher m = java.util.regex.Pattern.compile("&#([0-9]+);").matcher(text);
        StringBuilder out = new StringBuilder();
        while (m.find()) {
            m.appendReplacement(out, java.util.regex.Matcher.quoteReplacement(String.valueOf((char) Integer.parseInt(m.group(1)))));
        }
        m.appendTail(out);
        return out.toString();
    }

    @Test
    void noAttackValueSurvives() {
        for (String attack : ATTACKS) {
            String cleaned = HtmlCleaner.clean(attack);
            // Text inside a quoted attribute value is data (its < and > are escaped), so look at the markup without it ...
            String lower = cleaned.replaceAll("=\"[^\"]*\"", "=\"\"").toLowerCase();
            for (String bad : FORBIDDEN) {
                assertFalse(lower.contains(bad), "\"" + bad + "\" survived in: " + cleaned + "   (from: " + attack + ")");
            }
            // ... and look at the two values a browser acts on: where a link or a picture points.
            java.util.regex.Matcher m = java.util.regex.Pattern.compile("(?:href|src)=\"([^\"]*)\"").matcher(cleaned);
            while (m.find()) {
                String target = decode(m.group(1)).trim().toLowerCase();
                assertTrue(target.startsWith("http://") || target.startsWith("https://") || target.startsWith("mailto:")
                        || target.startsWith("data:image/png;") || target.startsWith("data:image/jpeg;")
                        || target.startsWith("data:image/gif;") || target.startsWith("data:image/webp;") || !target.contains(":"),
                        "an unsafe address survived: " + target + " in " + cleaned);
            }
        }
    }

    @Test
    void whatIsCleanedIsCleanedAgainWithoutChange() {
        for (String attack : ATTACKS) {
            String once = HtmlCleaner.clean(attack);
            assertEquals(once, HtmlCleaner.clean(once), "cleaning is stable for: " + attack);
        }
    }

    @Test
    void theFormattingOfTheEditorStays() {
        String ok = "<p>Hello <b>bold</b> <i>it</i> <u>under</u> <s>gone</s></p><h2>Head</h2><ul><li>one</li></ul>"
                + "<blockquote>q</blockquote><pre><code>x &lt; y</code></pre>"
                + "<table><tbody><tr><td colspan=\"2\">cell</td></tr></tbody></table>";
        String cleaned = HtmlCleaner.clean(ok);
        for (String keep : List.of("<b>bold</b>", "<i>it</i>", "<u>under</u>", "<h2>Head</h2>", "<li>one</li>", "<blockquote>q</blockquote>",
                "<code>x &lt; y</code>", "colspan=\"2\"")) {
            assertTrue(cleaned.contains(keep), keep + " should stay in: " + cleaned);
        }
    }

    @Test
    void linksAndPicturesKeepOnlyWhatIsSafe() {
        String link = HtmlCleaner.clean("<a href=\"https://example.test/page\" title=\"t\">good</a><a href=\"mailto:a@example.test\">mail</a>");
        assertTrue(link.contains("href=\"https://example.test/page\"") && decode(link).contains("mailto:a@example.test"), link);
        assertTrue(link.contains("noopener") && link.contains("noreferrer") && link.contains("nofollow"), "every link carries its rel: " + link);

        String png = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";
        String pic = HtmlCleaner.clean("<img src=\"" + png + "\" alt=\"dot\" width=\"10\" height=\"10\"><img src=\"https://example.test/a.png\" alt=\"far\">");
        assertEquals(1, pic.split("<img", -1).length - 1, "only the pasted bitmap is a picture: " + pic);
        assertTrue(pic.contains("alt=\"dot\"") && !pic.contains("example.test"), pic);
        assertFalse(HtmlCleaner.clean("<img src=\"https://example.test/a.png\">").contains("<img"), "a picture from another site is dropped (the CSP would not show it)");
        assertFalse(HtmlCleaner.clean("<img src=\"data:image/svg+xml;base64,PHN2Zz4=\">").contains("<img"), "an SVG picture is dropped");
        assertFalse(HtmlCleaner.clean("<img width=\"100px;x\" src=\"" + png + "\">").contains("100px"), "a size is a number");
    }

    @Test
    void textInsideTheDroppedElementsGoesWithThem() {
        String cleaned = HtmlCleaner.clean("before<script>alert('secret code')</script><style>.x{}</style>after");
        assertEquals("beforeafter", cleaned);
    }

    @Test
    void thereIsSomethingToReadOrNot() {
        assertFalse(HtmlCleaner.hasContent(HtmlCleaner.clean("<p></p><p>&nbsp;</p>")));
        assertFalse(HtmlCleaner.hasContent(HtmlCleaner.clean("<script>alert(1)</script>")));
        assertTrue(HtmlCleaner.hasContent(HtmlCleaner.clean("<p>x</p>")));
        assertTrue(HtmlCleaner.hasContent(HtmlCleaner.clean("<img src=\"data:image/png;base64,iVBORw0KGgo=\">")));
        assertFalse(HtmlCleaner.hasContent(HtmlCleaner.clean("<img src=\"https://example.test/a.png\">")));
    }
}
