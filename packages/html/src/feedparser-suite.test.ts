import { describe, expect, it } from "vitest";
import { parseFeed } from "./index.js";
import type { FeedType } from "./index.js";

/**
 * Cases of the `wellformed` tests of feedparser, from the folders `rss`,
 * `atom10`, `rdf`, `itunes`, `base` and `namespace` of
 * https://github.com/kurtmckee/feedparser at commit a22c5521, and its
 * `tests/json` example. Each case checks the fields feedparser checks that
 * have a place in `FeedType`, mapped to their names here. A case with
 * `differs` gives another value than feedparser on purpose, for that reason,
 * and checks what this package gives. Cases of Atom 0.3, cases that expect a
 * parse error and cases that only check fields with no place here are left
 * out.
 *
 * The cases are used under this licence:
 *
 * Copyright (C) 2010-2025 Kurt McKee <contactme@kurtmckee.org>
 * Copyright (C) 2002-2008 Mark Pilgrim
 * All rights reserved.
 *
 * Redistribution and use in source and binary forms, with or without modification,
 * are permitted provided that the following conditions are met:
 *
 * *   Redistributions of source code must retain the above copyright notice,
 *     this list of conditions and the following disclaimer.
 * *   Redistributions in binary form must reproduce the above copyright notice,
 *     this list of conditions and the following disclaimer in the documentation
 *     and/or other materials provided with the distribution.
 *
 * THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS 'AS IS'
 * AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
 * IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE
 * ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT OWNER OR CONTRIBUTORS BE
 * LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR
 * CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF
 * SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS
 * INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN
 * CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE)
 * ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE
 * POSSIBILITY OF SUCH DAMAGE.
 */

/** A path of `FeedType` and its value, or no value when it is left out. */
type CheckType = [path: string, value?: string | number | boolean];

type CaseType = {
    name: string;
    xml: string;
    url?: string;
    differs?: string;
    checks: CheckType[];
};

const cases = [
    {
        name: "rss/channel_author.xml",
        xml: '<rss version="2.0">\n<channel>\n<author>Example editor (me@example.com)</author>\n</channel>\n</rss>',
        checks: [["@author", "Example editor (me@example.com)"]],
    },
    {
        name: "rss/channel_author_map_author_detail_email.xml",
        xml: '<rss version="2.0">\n<channel>\n<author>Example editor (me@example.com)</author>\n</channel>\n</rss>',
        checks: [["authors.0.email", "me@example.com"]],
    },
    {
        name: "rss/channel_author_map_author_detail_email_2.xml",
        xml: '<rss version="2.0">\n<channel>\n<author>Example editor (me+spam@example.com)</author>\n</channel>\n</rss>',
        checks: [["authors.0.email", "me+spam@example.com"]],
    },
    {
        name: "rss/channel_author_map_author_detail_email_3.xml",
        xml: '<rss version="2.0">\n<channel>\n<author>me@example.com (Example editor)</author>\n</channel>\n</rss>',
        checks: [["authors.0.email", "me@example.com"]],
    },
    {
        name: "rss/channel_author_map_author_detail_name.xml",
        xml: '<rss version="2.0">\n<channel>\n<author>Example editor (me@example.com)</author>\n</channel>\n</rss>',
        checks: [["authors.0.name", "Example editor"]],
    },
    {
        name: "rss/channel_author_map_author_detail_name_2.xml",
        xml: '<rss version="2.0">\n<channel>\n<author>me@example.com (Example editor)</author>\n</channel>\n</rss>',
        checks: [["authors.0.name", "Example editor"]],
    },
    {
        name: "rss/channel_category.xml",
        xml: '<rss version="2.0">\n<channel>\n<category>Example category</category>\n</channel>\n</rss>',
        checks: [["categories.0", "Example category"]],
    },
    {
        name: "rss/channel_category_multiple_2.xml",
        xml: '<rss version="2.0">\n<channel>\n<category>Example category 1</category>\n<category>Example category 2</category>\n</channel>\n</rss>',
        checks: [["categories.1", "Example category 2"]],
    },
    {
        name: "rss/channel_copyright.xml",
        xml: '<rss version="2.0">\n<channel>\n<copyright>Example copyright</copyright>\n</channel>\n</rss>',
        checks: [["copyright", "Example copyright"]],
    },
    {
        name: "rss/channel_dc_author.xml",
        xml: '<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/">\n<channel>\n<dc:author>Example editor</dc:author>\n</channel>\n</rss>',
        checks: [["@author"], ["authors.0.name"]],
        differs: "dc:author is not a Dublin Core element, and is not read",
    },
    {
        name: "rss/channel_dc_author_map_author_detail_email.xml",
        xml: '<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/">\n<channel>\n<dc:author>Example editor (me@example.com)</dc:author>\n</channel>\n</rss>',
        checks: [["authors.0.email"]],
        differs: "dc:author is not a Dublin Core element, and is not read",
    },
    {
        name: "rss/channel_dc_author_map_author_detail_name.xml",
        xml: '<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/">\n<channel>\n<dc:author>Example editor (me@example.com)</dc:author>\n</channel>\n</rss>',
        checks: [["authors.0.name"]],
        differs: "dc:author is not a Dublin Core element, and is not read",
    },
    {
        name: "rss/channel_dc_creator.xml",
        xml: '<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/">\n<channel>\n<dc:creator>Example editor</dc:creator>\n</channel>\n</rss>',
        checks: [["@author", "Example editor"]],
    },
    {
        name: "rss/channel_dc_creator_map_author_detail_email.xml",
        xml: '<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/">\n<channel>\n<dc:creator>Example editor (me@example.com)</dc:creator>\n</channel>\n</rss>',
        checks: [["authors.0.email", "me@example.com"]],
    },
    {
        name: "rss/channel_dc_creator_map_author_detail_name.xml",
        xml: '<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/">\n<channel>\n<dc:creator>Example editor (me@example.com)</dc:creator>\n</channel>\n</rss>',
        checks: [["authors.0.name", "Example editor"]],
    },
    {
        name: "rss/channel_dc_rights.xml",
        xml: '<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/">\n<channel>\n<dc:rights>Example copyright</dc:rights>\n</channel>\n</rss>',
        checks: [["copyright", "Example copyright"]],
    },
    {
        name: "rss/channel_dc_subject.xml",
        xml: '<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/">\n<channel>\n<dc:subject>Example category</dc:subject>\n</channel>\n</rss>',
        checks: [["categories.0", "Example category"]],
    },
    {
        name: "rss/channel_dc_subject_2.xml",
        xml: '<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/">\n<channel>\n<dc:subject>Example category</dc:subject>\n</channel>\n</rss>',
        checks: [["categories.0", "Example category"]],
    },
    {
        name: "rss/channel_dc_subject_multiple.xml",
        xml: '<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/">\n<channel>\n<dc:subject>Example category 1</dc:subject>\n<dc:subject>Example category 2</dc:subject>\n</channel>\n</rss>',
        checks: [["categories.1", "Example category 2"]],
    },
    {
        name: "rss/channel_dc_title.xml",
        xml: '<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/">\n<channel>\n<dc:title>Example title</dc:title>\n</channel>\n</rss>',
        checks: [["title", "Example title"]],
    },
    {
        name: "rss/channel_description.xml",
        xml: '<rss version="2.0">\n<channel>\n<description>Example description</description>\n</channel>\n</rss>',
        checks: [["description", "Example description"]],
    },
    {
        name: "rss/channel_description_escaped_markup.xml",
        xml: '<rss version="2.0">\n<channel>\n<description>&lt;p&gt;Example description&lt;/p&gt;</description>\n</channel>\n</rss>',
        checks: [["description", "Example description"]],
        differs: "titles, descriptions and notices are plain text",
    },
    {
        name: "rss/channel_description_map_tagline.xml",
        xml: '<rss version="2.0">\n<channel>\n<description>Example description</description>\n</channel>\n</rss>',
        checks: [["description", "Example description"]],
    },
    {
        name: "rss/channel_description_naked_markup.xml",
        xml: '<rss version="2.0">\n<channel>\n<description><p>Example description</p></description>\n</channel>\n</rss>',
        checks: [["description", "Example description"]],
        differs: "titles, descriptions and notices are plain text",
    },
    {
        name: "rss/channel_description_shorttag.xml",
        xml: '<rss version="2.0">\n<channel>\n<description/>\n<link>http://example.com/</link>\n</channel>\n</rss>',
        checks: [["description"], ["url", "http://example.com/"]],
    },
    {
        name: "rss/channel_generator.xml",
        xml: '<rss version="2.0">\n<channel>\n<generator>Example generator</generator>\n</channel>\n</rss>',
        checks: [["generator", "Example generator"]],
    },
    {
        name: "rss/channel_image_link_conflict.xml",
        xml: '<rss version="2.0">\n<channel>\n<link>http://channel.example.com/</link>\n<image>\n<link>http://image.example.com/</link>\n</image>\n</channel>\n</rss>',
        checks: [["url", "http://channel.example.com/"]],
    },
    {
        name: "rss/channel_image_title_conflict.xml",
        xml: '<rss version="2.0">\n<channel>\n<title>Real title</title>\n<image>\n<title>textInput title</title>\n</image>\n</channel>\n</rss>',
        checks: [["title", "Real title"]],
    },
    {
        name: "rss/channel_image_url.xml",
        xml: '<rss version="2.0">\n<channel>\n<image>\n<title>Sample image</title>\n<url>http://example.org/url</url>\n<link>http://example.org/link</link>\n<width>80</width>\n<height>15</height>\n<description>Available in Netscape RSS 0.91</description>\n</image>\n</channel>\n</rss>',
        checks: [["image", "http://example.org/url"]],
    },
    {
        name: "rss/channel_link.xml",
        xml: '<rss version="2.0">\n<channel>\n<link>http://example.com/</link>\n</channel>\n</rss>',
        checks: [["url", "http://example.com/"]],
    },
    {
        name: "rss/channel_managingEditor.xml",
        xml: '<rss version="2.0">\n<channel>\n<managingEditor>Example editor</managingEditor>\n</channel>\n</rss>',
        checks: [["@author", "Example editor"]],
    },
    {
        name: "rss/channel_managingEditor_map_author_detail_email.xml",
        xml: '<rss version="2.0">\n<channel>\n<managingEditor>Example editor (me@example.com)</managingEditor>\n</channel>\n</rss>',
        checks: [["authors.0.email", "me@example.com"]],
    },
    {
        name: "rss/channel_managingEditor_map_author_detail_name.xml",
        xml: '<rss version="2.0">\n<channel>\n<managingEditor>Example editor (me@example.com)</managingEditor>\n</channel>\n</rss>',
        checks: [["authors.0.name", "Example editor"]],
    },
    {
        name: "rss/channel_textInput_description_conflict.xml",
        xml: '<rss version="2.0">\n<channel>\n<description>Real description</description>\n<textInput>\n<description>textInput description</description>\n</textInput>\n</channel>\n</rss>',
        checks: [["description", "Real description"]],
    },
    {
        name: "rss/channel_textInput_link_conflict.xml",
        xml: '<rss version="2.0">\n<channel>\n<link>http://channel.example.com/</link>\n<textInput>\n<link>http://textinput.example.com/</link>\n</textInput>\n</channel>\n</rss>',
        checks: [["url", "http://channel.example.com/"]],
    },
    {
        name: "rss/channel_textInput_title_conflict.xml",
        xml: '<rss version="2.0">\n<channel>\n<title>Real title</title>\n<textInput>\n<title>textInput title</title>\n</textInput>\n</channel>\n</rss>',
        checks: [["title", "Real title"]],
    },
    {
        name: "rss/channel_title.xml",
        xml: '<rss version="2.0">\n<channel>\n<title>Example feed</title>\n</channel>\n</rss>',
        checks: [["title", "Example feed"]],
    },
    {
        name: "rss/channel_title_apos.xml",
        xml: '<rss version="0.91">\n<channel>\n<title>Mark&apos;s title</title>\n</channel>\n</rss>',
        checks: [["title", "Mark's title"]],
    },
    {
        name: "rss/channel_title_gt.xml",
        xml: '<rss version="0.91">\n<channel>\n<title>2 &gt; 1</title>\n</channel>\n</rss>',
        checks: [["title", "2 > 1"]],
    },
    {
        name: "rss/channel_title_lt.xml",
        xml: '<rss version="0.91">\n<channel>\n<title>1 &lt; 2</title>\n</channel>\n</rss>',
        checks: [["title", "1 < 2"]],
    },
    {
        name: "rss/entity_in_doctype.xml",
        xml: '<!DOCTYPE rss [\n  <!ENTITY id "tag:example.com,">\n]>\n\n<rss version="2.0">\n<channel>\n<item>\n<guid isPermaLink=\'false\'>&id;2006-05-04:/blog/</guid>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.id", "&id;2006-05-04:/blog/"]],
        differs: "nothing a DOCTYPE declares is expanded",
    },
    {
        name: "rss/item_author.xml",
        xml: '<rss version="2.0">\n<channel>\n<item>\n<author>Example editor</author>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.@author", "Example editor"]],
    },
    {
        name: "rss/item_author_map_author_detail_email.xml",
        xml: '<rss version="2.0">\n<channel>\n<item>\n<author>Example editor (me@example.com)</author>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.authors.0.email", "me@example.com"]],
    },
    {
        name: "rss/item_author_map_author_detail_email2.xml",
        xml: '<rss version="2.0">\n<channel>\n<item>\n<author>Example editor &lt;me@example.com&gt;</author>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.authors.0.email", "me@example.com"]],
    },
    {
        name: "rss/item_author_map_author_detail_email3.xml",
        xml: '<rss version="2.0">\n<channel>\n<item>\n<author>me@example.com (Example editor)</author>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.authors.0.email", "me@example.com"]],
    },
    {
        name: "rss/item_author_map_author_detail_name.xml",
        xml: '<rss version="2.0">\n<channel>\n<item>\n<author>Example editor (me@example.com)</author>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.authors.0.name", "Example editor"]],
    },
    {
        name: "rss/item_author_map_author_detail_name2.xml",
        xml: '<rss version="2.0">\n<channel>\n<item>\n<author>Example editor &lt;me@example.com&gt;</author>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.authors.0.name", "Example editor"]],
    },
    {
        name: "rss/item_author_map_author_detail_name3.xml",
        xml: '<rss version="2.0">\n<channel>\n<item>\n<author>me@example.com (Example editor)</author>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.authors.0.name", "Example editor"]],
    },
    {
        name: "rss/item_category.xml",
        xml: '<rss version="2.0">\n<channel>\n<item>\n<category>Example category</category>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.categories.0", "Example category"]],
    },
    {
        name: "rss/item_category_multiple_2.xml",
        xml: '<rss version="2.0">\n<channel>\n<item>\n<category>Example category 1</category>\n<category>Example category 2</category>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.categories.1", "Example category 2"]],
    },
    {
        name: "rss/item_comments.xml",
        xml: '<rss version="2.0">\n<channel>\n<item>\n<comments>http://example.com/</comments>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.commentsUrl", "http://example.com/"]],
    },
    {
        name: "rss/item_content_encoded.xml",
        xml: '<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/">\n<channel>\n<item>\n<content:encoded>&lt;p&gt;Example content&lt;/p&gt;</content:encoded>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.@content", "<p>Example content</p>"]],
    },
    {
        name: "rss/item_dc_author.xml",
        xml: '<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/">\n<channel>\n<item>\n<dc:author>Example editor</dc:author>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.@author"]],
        differs: "dc:author is not a Dublin Core element, and is not read",
    },
    {
        name: "rss/item_dc_author_map_author_detail_email.xml",
        xml: '<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/">\n<channel>\n<item>\n<dc:author>Example editor (me@example.com)</dc:author>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.authors.0.email"]],
        differs: "dc:author is not a Dublin Core element, and is not read",
    },
    {
        name: "rss/item_dc_author_map_author_detail_name.xml",
        xml: '<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/">\n<channel>\n<item>\n<dc:author>Example editor (me@example.com)</dc:author>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.authors.0.name"]],
        differs: "dc:author is not a Dublin Core element, and is not read",
    },
    {
        name: "rss/item_dc_creator.xml",
        xml: '<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/">\n<channel>\n<item>\n<dc:creator>Example editor</dc:creator>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.@author", "Example editor"]],
    },
    {
        name: "rss/item_dc_creator_map_author_detail_email.xml",
        xml: '<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/">\n<channel>\n<item>\n<dc:creator>Example editor (me@example.com)</dc:creator>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.authors.0.email", "me@example.com"]],
    },
    {
        name: "rss/item_dc_creator_map_author_detail_name.xml",
        xml: '<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/">\n<channel>\n<item>\n<dc:creator>Example editor (me@example.com)</dc:creator>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.authors.0.name", "Example editor"]],
    },
    {
        name: "rss/item_dc_description.xml",
        xml: '<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/">\n<channel>\n<item>\n<dc:description>Example description</dc:description>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.@summary", "Example description"]],
    },
    {
        name: "rss/item_dc_subject.xml",
        xml: '<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/">\n<channel>\n<item>\n<dc:subject>Example category</dc:subject>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.categories.0", "Example category"]],
    },
    {
        name: "rss/item_dc_subject_2.xml",
        xml: '<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/">\n<channel>\n<item>\n<dc:subject>Example category</dc:subject>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.categories.0", "Example category"]],
    },
    {
        name: "rss/item_dc_subject_multiple.xml",
        xml: '<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/">\n<channel>\n<item>\n<dc:subject>Example category 1</dc:subject>\n<dc:subject>Example category 2</dc:subject>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.categories.1", "Example category 2"]],
    },
    {
        name: "rss/item_dc_title.xml",
        xml: '<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/">\n<channel>\n<item>\n<dc:title>Example title</dc:title>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.title", "Example title"]],
    },
    {
        name: "rss/item_description.xml",
        xml: '<rss version="2.0">\n<channel>\n<item>\n<description>Example description</description>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.@summary", "Example description"]],
    },
    {
        name: "rss/item_description_and_summary.xml",
        xml: '<rss version="2.0">\n<channel>\n<item>\n<description>Example description</description>\n<summary>Example summary</summary>\n</item>\n</channel>\n</rss>',
        checks: [
            ["items.0.@summary", "Example description"],
            ["items.0.@content", "Example description"],
        ],
        differs: "an element of no feed format is not read",
    },
    {
        name: "rss/item_description_br.xml",
        xml: '<rss version="2.0">\n<channel>\n<item>\n<description><![CDATA[article title<br /><br /> article byline<br/><br/>text of article]]></description>\n</item>\n</channel>\n</rss>',
        checks: [
            [
                "items.0.@summary",
                "article title<br /><br /> article byline<br/><br/>text of article",
            ],
        ],
        differs:
            "HTML is not sanitized or rewritten, so it is spelled as the feed has it",
    },
    {
        name: "rss/item_description_br_shorttag.xml",
        xml: '<rss version="2.0">\n<channel>\n<item>\n<link>http://www.example.com/</link>\n<description>&lt;b&gt;x&lt;/b&gt;&lt;br/&gt;</description>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.@summary", "<b>x</b><br/>"]],
        differs:
            "HTML is not sanitized or rewritten, so it is spelled as the feed has it",
    },
    {
        name: "rss/item_description_code_br.xml",
        xml: '<rss version="2.0">\n<channel>\n<item>\n<link>http://www.example.com/</link>\n<description><![CDATA[<code>&lt;br /></code>]]></description>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.@summary", "<code>&lt;br /></code>"]],
    },
    {
        name: "rss/item_description_escaped_markup.xml",
        xml: '<rss version="2.0">\n<channel>\n<item>\n<description>&lt;p&gt;Example description&lt;/p&gt;</description>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.@summary", "<p>Example description</p>"]],
    },
    {
        name: "rss/item_description_map_summary.xml",
        xml: '<rss version="2.0">\n<channel>\n<item>\n<description>Example description</description>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.@summary", "Example description"]],
    },
    {
        name: "rss/item_description_naked_markup.xml",
        xml: '<rss version="2.0">\n<channel>\n<item>\n<description><p>Example description</p></description>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.@summary", "<p>Example description</p>"]],
    },
    {
        name: "rss/item_description_not_a_doctype.xml",
        xml: '<rss>\n<item>\n<description>&lt;!\' &lt;a href="foo"&gt;</description>\n</item>\n</rss>',
        checks: [["items.0.@summary", '<!\' <a href="foo">']],
        differs:
            "HTML is not sanitized or rewritten, so it is spelled as the feed has it",
    },
    {
        name: "rss/item_description_not_a_doctype2.xml",
        xml: "<rss>\n<item>\n<description><![CDATA[ <!DOCTYPE ]]></description>\n</item>\n</rss>",
        checks: [["items.0.@summary", "<!DOCTYPE"]],
    },
    {
        name: "rss/item_enclosure_length.xml",
        xml: '<rss version="2.0">\n<channel>\n<item>\n<enclosure url="http://example.com/" length="100000" type="image/jpeg" />\n<link>http://example.com/</link>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.attachments.0.sizeInBytes", 100000]],
    },
    {
        name: "rss/item_enclosure_type.xml",
        xml: '<rss version="2.0">\n<channel>\n<item>\n<enclosure url="http://example.com/" length="100000" type="image/jpeg" />\n<link>http://example.com/</link>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.attachments.0.mimeType", "image/jpeg"]],
    },
    {
        name: "rss/item_enclosure_url.xml",
        xml: '<rss version="2.0">\n<channel>\n<item>\n<enclosure url="http://example.com/" length="100000" type="image/jpeg" />\n<link>http://example.com/</link>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.attachments.0.url", "http://example.com/"]],
    },
    {
        name: "rss/item_fullitem.xml",
        xml: '<rss version="2.0">\n<channel>\n<item>\n<fullitem>&lt;p&gt;Example content&lt;/p&gt;</fullitem>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.@content"]],
        differs: "an element of no feed format is not read",
    },
    {
        name: "rss/item_guid.xml",
        xml: '<rss version="2.0">\n<channel>\n<item>\n<guid>http://guid.example.com/</guid>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.id", "http://guid.example.com/"]],
    },
    {
        name: "rss/item_guid_conflict_link.xml",
        xml: '<rss version="2.0">\n<channel>\n<item>\n<link>http://link.example.com/</link>\n<guid>http://guid.example.com/</guid>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.url", "http://link.example.com/"]],
    },
    {
        name: "rss/item_guid_isPermaLink_conflict_link.xml",
        xml: '<rss version="2.0">\n<channel>\n<item>\n<link>http://link.example.com/</link>\n<guid isPermaLink="true">http://guid.example.com/</guid>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.url", "http://link.example.com/"]],
    },
    {
        name: "rss/item_guid_isPermaLink_map_link.xml",
        xml: '<rss version="2.0">\n<channel>\n<item>\n<guid isPermaLink="true">http://guid.example.com/</guid>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.url", "http://guid.example.com/"]],
    },
    {
        name: "rss/item_guid_map_link.xml",
        xml: '<rss version="2.0">\n<channel>\n<item>\n<guid>http://guid.example.com/</guid>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.url", "http://guid.example.com/"]],
    },
    {
        name: "rss/item_guid_not_permalink_conflict_link.xml",
        xml: '<rss version="2.0">\n<channel>\n<item>\n<link>http://link.example.com/</link>\n<guid isPermaLink="false">http://guid.example.com/</guid>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.url", "http://link.example.com/"]],
    },
    {
        name: "rss/item_guid_not_permalink_not_url.xml",
        xml: '<rss version="2.0" xml:base="http://dom.test/">\n<channel>\n<item>\n<guid isPermaLink="false">abc</guid>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.id", "abc"]],
    },
    {
        name: "rss/item_image_link_conflict.xml",
        xml: '<rss version="2.0">\n<channel>\n    <item>\n        <link>http://item.TEST/</link>\n        <image>\n            <link>http://item.TEST/imagelink</link>\n        </image>\n    </item>\n</channel>\n</rss>',
        checks: [["items.0.url", "http://item.TEST/"]],
    },
    {
        name: "rss/item_link.xml",
        xml: '<rss version="2.0">\n<channel>\n<item>\n<link>http://example.com/</link>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.url", "http://example.com/"]],
    },
    {
        name: "rss/item_madeup_tags_element.xml",
        xml: "<rss><channel><item>\n  <tags>tag one, tag two</tags>\n  <category>category one</category>\n</item></channel></rss>",
        checks: [
            ["items.0.categories.0", "category one"],
            ["items.0.categories.1"],
            ["items.0.categories.2"],
        ],
        differs: "an element of no feed format is not read",
    },
    {
        name: "rss/item_multiple_dc_creator.xml",
        xml: '<?xml version="1.0" encoding="utf-8"?>\n<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/">\n<channel>\n<item>\n<dc:creator>First Author</dc:creator>\n<dc:creator>Second Author</dc:creator>\n</item>\n</channel>\n</rss>',
        checks: [
            ["items.0.authors.0.name", "First Author"],
            ["items.0.authors.1.name", "Second Author"],
        ],
    },
    {
        name: "rss/item_summary_and_description.xml",
        xml: '<rss version="2.0">\n<channel>\n<item>\n<summary>Example summary</summary>\n<description>Example description</description>\n</item>\n</channel>\n</rss>',
        checks: [
            ["items.0.@summary", "Example description"],
            ["items.0.@content", "Example description"],
        ],
        differs: "an element of no feed format is not read",
    },
    {
        name: "rss/item_title.xml",
        xml: '<rss version="2.0">\n<channel>\n<item>\n<title>Item 1 title</title>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.title", "Item 1 title"]],
    },
    {
        name: "rss/item_xhtml_body.xml",
        xml: '<rss version="2.0">\n<channel>\n<item>\n<body xmlns="http://www.w3.org/1999/xhtml">\n<p>Example content</p>\n</body>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.@content"]],
        differs: "an element of no feed format is not read",
    },
    {
        name: "rss/rss_namespace_1.xml",
        xml: '<rss xmlns="http://backend.userland.com/rss">\n<channel>\n<description>Example description</description>\n</channel>\n</rss>',
        checks: [["description", "Example description"]],
    },
    {
        name: "rss/rss_namespace_2.xml",
        xml: '<rss xmlns="http://backend.userland.com/rss2">\n<channel>\n<description>Example description</description>\n</channel>\n</rss>',
        checks: [["description", "Example description"]],
    },
    {
        name: "rss/rss_namespace_3.xml",
        xml: '<rss xmlns="http://backend.userland.com/rss2.1">\n<channel>\n<description>Example description</description>\n</channel>\n</rss>',
        checks: [["description", "Example description"]],
    },
    {
        name: "rss/rss_namespace_4.xml",
        xml: '<rss xmlns="http://blogs.law.harvard.edu/tech/rss">\n<channel>\n<description>Example description</description>\n</channel>\n</rss>',
        checks: [["description", "Example description"]],
    },
    {
        name: "atom10/ampersand_in_attr.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n  <title type="xhtml"><div xmlns="http://www.w3.org/1999/xhtml">Example <a href="http://example.com/?a=1&amp;b=2">test</a></div></title>\n</feed>',
        checks: [["title", "Example test"]],
        differs: "titles, descriptions and notices are plain text",
    },
    {
        name: "atom10/atom10_namespace.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n  <title>Example Atom</title>\n</feed>',
        checks: [["title", "Example Atom"]],
    },
    {
        name: "atom10/entry_author_email.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n  <author>\n    <name>Example author</name>\n    <email>me@example.com</email>\n    <uri>http://example.com/</uri>\n  </author>\n</entry>\n</feed>',
        checks: [["items.0.authors.0.email", "me@example.com"]],
    },
    {
        name: "atom10/entry_author_map_author.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n  <author>\n    <name>Example author</name>\n    <email>me@example.com</email>\n    <uri>http://example.com/</uri>\n  </author>\n</entry>\n</feed>',
        checks: [["items.0.@author", "Example author (me@example.com)"]],
    },
    {
        name: "atom10/entry_author_map_author_2.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n  <author>\n    <name>Example author</name>\n    <uri>http://example.com/</uri>\n  </author>\n</entry>\n</feed>',
        checks: [["items.0.@author", "Example author"]],
    },
    {
        name: "atom10/entry_author_name.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n  <author>\n    <name>Example author</name>\n    <email>me@example.com</email>\n    <uri>http://example.com/</uri>\n  </author>\n</entry>\n</feed>',
        checks: [["items.0.authors.0.name", "Example author"]],
    },
    {
        name: "atom10/entry_author_uri.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n  <author>\n    <name>Example author</name>\n    <email>me@example.com</email>\n    <uri>http://example.com/</uri>\n  </author>\n</entry>\n</feed>',
        checks: [["items.0.authors.0.url", "http://example.com/"]],
    },
    {
        name: "atom10/entry_author_url.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n  <author>\n    <name>Example author</name>\n    <email>me@example.com</email>\n    <url>http://example.com/</url>\n  </author>\n</entry>\n</feed>',
        checks: [["items.0.authors.0.url"]],
        differs: "the url element of an author is Atom 0.3; Atom 1.0 has uri",
    },
    {
        name: "atom10/entry_authors_email.xml",
        xml: '<?xml version="1.0" encoding="utf-8"?>\n<feed xmlns="http://www.w3.org/2005/Atom">\n  <entry>\n    <author>\n      <email>one@one.com</email>\n    </author>\n    <author>\n      <email>two@two.com</email>\n    </author>\n  </entry>\n</feed>',
        checks: [
            ["items.0.authors.0.email", "one@one.com"],
            ["items.0.authors.1.email", "two@two.com"],
        ],
    },
    {
        name: "atom10/entry_authors_name.xml",
        xml: '<?xml version="1.0" encoding="utf-8"?>\n<feed xmlns="http://www.w3.org/2005/Atom">\n  <entry>\n    <author>\n      <name>one</name>\n    </author>\n    <author>\n      <name>two</name>\n    </author>\n  </entry>\n</feed>',
        checks: [
            ["items.0.authors.0.name", "one"],
            ["items.0.authors.1.name", "two"],
        ],
    },
    {
        name: "atom10/entry_authors_uri.xml",
        xml: '<?xml version="1.0" encoding="utf-8"?>\n<feed xmlns="http://www.w3.org/2005/Atom">\n  <entry>\n    <author>\n      <uri>http://one.com/</uri>\n    </author>\n    <author>\n      <uri>http://two.com/</uri>\n    </author>\n  </entry>\n</feed>',
        checks: [
            ["items.0.authors.0.url", "http://one.com/"],
            ["items.0.authors.1.url", "http://two.com/"],
        ],
    },
    {
        name: "atom10/entry_authors_url.xml",
        xml: '<?xml version="1.0" encoding="utf-8"?>\n<feed xmlns="http://www.w3.org/2005/Atom">\n  <entry>\n    <author>\n      <url>http://one.com/</url>\n    </author>\n    <author>\n      <url>http://two.com/</url>\n    </author>\n  </entry>\n</feed>',
        checks: [["items.0.authors.0.url"], ["items.0.authors.1.url"]],
        differs: "the url element of an author is Atom 0.3; Atom 1.0 has uri",
    },
    {
        name: "atom10/entry_category_term.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n  <category term="atom10" scheme="http://feedparser.org/tests/" label="Atom 1.0 tests"/>\n</entry>\n</feed>',
        checks: [["items.0.categories.0", "atom10"]],
    },
    {
        name: "atom10/entry_category_term_non_ascii.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n  <category term="Freiräume" scheme="http://feedparser.org/tests/" label="Atom 1.0 tests"/>\n</entry>\n</feed>',
        checks: [["items.0.categories.0", "Freiräume"]],
    },
    {
        name: "atom10/entry_content_and_summary.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n  <content>Example Atom</content>\n  <summary>Summary</summary>\n</entry>\n</feed>',
        checks: [["items.0.@summary", "Summary"]],
    },
    {
        name: "atom10/entry_content_application_xml.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n  <content type="xhtml"><div xmlns="http://www.w3.org/1999/xhtml">Example <b>Atom</b></div></content>\n</entry>\n</feed>',
        checks: [["items.0.@content", "Example <b>Atom</b>"]],
    },
    {
        name: "atom10/entry_content_base64.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n  <content type="application/octet-stream">\n    RXhhbXBsZSA8Yj5BdG9tPC9iPg==\n  </content>\n</entry>\n</feed>',
        checks: [["items.0.@content"]],
        differs:
            "base64 content of a type that is not text, html or xhtml is not read",
    },
    {
        name: "atom10/entry_content_base64_2.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n<content type="application/octet-stream">\nPHA+SGlzdG9yeSBvZiB0aGUgJmx0O2JsaW5rJmd0OyB0YWc8L3A+\n</content>\n</entry>\n</feed>',
        checks: [["items.0.@content"]],
        differs:
            "base64 content of a type that is not text, html or xhtml is not read",
    },
    {
        name: "atom10/entry_content_div_escaped_markup.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n  <content type="html"><div xmlns="http://www.w3.org/1999/xhtml">Example &lt;b&gt;Atom&lt;/b&gt;</div></content>\n</entry>\n</feed>',
        checks: [
            [
                "items.0.@content",
                '<div xmlns="http://www.w3.org/1999/xhtml">Example &lt;b&gt;Atom&lt;/b&gt;</div>',
            ],
        ],
        differs: "markup left inside html content is written back as it is",
    },
    {
        name: "atom10/entry_content_escaped_markup.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n  <content type="html">Example &lt;b&gt;Atom&lt;/b&gt;</content>\n</entry>\n</feed>',
        checks: [["items.0.@content", "Example <b>Atom</b>"]],
    },
    {
        name: "atom10/entry_content_inline_markup.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n  <content type="xhtml"><div xmlns="http://www.w3.org/1999/xhtml">Example <b>Atom</b></div></content>\n</entry>\n</feed>',
        checks: [["items.0.@content", "Example <b>Atom</b>"]],
    },
    {
        name: "atom10/entry_content_inline_markup_2.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n  <content type="xhtml"><div xmlns="http://www.w3.org/1999/xhtml">History of the &lt;blink&gt; tag</div></content>\n</entry>\n</feed>',
        checks: [["items.0.@content", "History of the &lt;blink&gt; tag"]],
    },
    {
        name: "atom10/entry_content_text_plain.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n  <content type="text">Example Atom</content>\n</entry>\n</feed>',
        checks: [["items.0.@content", "Example Atom"]],
    },
    {
        name: "atom10/entry_content_text_plain_brackets.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n  <content type="text">History of the &lt;blink&gt; tag</content>\n</entry>\n</feed>',
        checks: [["items.0.@content", "History of the <blink> tag"]],
    },
    {
        name: "atom10/entry_content_value.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n  <content>Example Atom</content>\n</entry>\n</feed>',
        checks: [["items.0.@content", "Example Atom"]],
    },
    {
        name: "atom10/entry_id.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n  <id>http://example.com/</id>\n</entry>\n</feed>',
        checks: [["items.0.id", "http://example.com/"]],
    },
    {
        name: "atom10/entry_id_map_guid.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n  <id>http://example.com/</id>\n</entry>\n</feed>',
        checks: [["items.0.id", "http://example.com/"]],
    },
    {
        name: "atom10/entry_id_no_normalization_1.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n  <id>http://www.example.org/thing</id>\n</entry>\n</feed>',
        checks: [["items.0.id", "http://www.example.org/thing"]],
    },
    {
        name: "atom10/entry_id_no_normalization_2.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n  <id>http://www.example.org/Thing</id>\n</entry>\n</feed>',
        checks: [["items.0.id", "http://www.example.org/Thing"]],
    },
    {
        name: "atom10/entry_id_no_normalization_3.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n  <id>http://www.EXAMPLE.org/thing</id>\n</entry>\n</feed>',
        checks: [["items.0.id", "http://www.EXAMPLE.org/thing"]],
    },
    {
        name: "atom10/entry_id_no_normalization_4.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n  <id>HTTP://www.example.org/thing</id>\n</entry>\n</feed>',
        checks: [["items.0.id", "HTTP://www.example.org/thing"]],
    },
    {
        name: "atom10/entry_id_no_normalization_5.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n  <id>http://www.example.com/~bob</id>\n</entry>\n</feed>',
        checks: [["items.0.id", "http://www.example.com/~bob"]],
    },
    {
        name: "atom10/entry_id_no_normalization_6.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n  <id>http://www.example.com/%7ebob</id>\n</entry>\n</feed>',
        checks: [["items.0.id", "http://www.example.com/%7ebob"]],
    },
    {
        name: "atom10/entry_id_no_normalization_7.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n  <id>http://www.example.com/%7Ebob</id>\n</entry>\n</feed>',
        checks: [["items.0.id", "http://www.example.com/%7Ebob"]],
    },
    {
        name: "atom10/entry_id_with_attributes.xml",
        xml: '<feed xmlns:bogus="http://dom.test/ns">\n    <entry>\n        <id bogus:attr="wrong">right</id>\n    </entry>\n</feed>',
        checks: [["items.0.id", "right"]],
    },
    {
        name: "atom10/entry_link_alternate_map_link.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n  <link rel="alternate" type="text/html" href="http://www.example.com/"/>\n</entry>\n</feed>',
        checks: [["items.0.url", "http://www.example.com/"]],
    },
    {
        name: "atom10/entry_link_alternate_map_link_2.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n  <link rel="alternate" type="application/xhtml+xml" href="http://www.example.com/"/>\n</entry>\n</feed>',
        checks: [["items.0.url", "http://www.example.com/"]],
    },
    {
        name: "atom10/entry_link_alternate_map_link_3.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n    <link rel="alternate" href="http://www.example.com/alternate"></link>\n    <link rel="related" type="text/html" href="http://www.example.com/related"></link>\n    <link rel="via" type="text/html" href="http://www.example.com/via"></link>\n</entry>\n</feed>',
        checks: [["items.0.url", "http://www.example.com/alternate"]],
    },
    {
        name: "atom10/entry_link_rel_enclosure_map_enclosure_length.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n  <link rel="enclosure" type="video/mpeg4" href="http://www.example.com/movie.mp4" length="42301"/>\n</entry>\n</feed>',
        checks: [["items.0.attachments.0.sizeInBytes", 42301]],
    },
    {
        name: "atom10/entry_link_rel_enclosure_map_enclosure_type.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n  <link rel="enclosure" type="video/mpeg4" href="http://www.example.com/movie.mp4"/>\n</entry>\n</feed>',
        checks: [["items.0.attachments.0.mimeType", "video/mpeg4"]],
    },
    {
        name: "atom10/entry_link_rel_enclosure_map_enclosure_url.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n  <link rel="enclosure" type="video/mpeg4" href="http://www.example.com/movie.mp4"/>\n</entry>\n</feed>',
        checks: [
            ["items.0.attachments.0.url", "http://www.example.com/movie.mp4"],
        ],
    },
    {
        name: "atom10/entry_summary.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n  <summary>Example Atom</summary>\n</entry>\n</feed>',
        checks: [["items.0.@summary", "Example Atom"]],
    },
    {
        name: "atom10/entry_summary_base64.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n  <summary type="application/octet-stream">\n    RXhhbXBsZSA8Yj5BdG9tPC9iPg==\n  </summary>\n</entry>\n</feed>',
        checks: [["items.0.@summary"]],
        differs:
            "base64 content of a type that is not text, html or xhtml is not read",
    },
    {
        name: "atom10/entry_summary_base64_2.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n<summary type="application/octet-stream">\nPHA+SGlzdG9yeSBvZiB0aGUgJmx0O2JsaW5rJmd0OyB0YWc8L3A+\n</summary>\n</entry>\n</feed>',
        checks: [["items.0.@summary"]],
        differs:
            "base64 content of a type that is not text, html or xhtml is not read",
    },
    {
        name: "atom10/entry_summary_content_value.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n  <summary>Example Atom</summary>\n</entry>\n</feed>',
        checks: [["items.0.@summary", "Example Atom"]],
    },
    {
        name: "atom10/entry_summary_escaped_markup.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n  <summary type="html">Example &lt;b&gt;Atom&lt;/b&gt;</summary>\n</entry>\n</feed>',
        checks: [["items.0.@summary", "Example Atom"]],
        differs: "titles, descriptions and notices are plain text",
    },
    {
        name: "atom10/entry_summary_inline_markup.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n  <summary type="xhtml"><div xmlns="http://www.w3.org/1999/xhtml">Example <b>Atom</b></div></summary>\n</entry>\n</feed>',
        checks: [["items.0.@summary", "Example Atom"]],
        differs: "titles, descriptions and notices are plain text",
    },
    {
        name: "atom10/entry_summary_inline_markup_2.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n  <summary type="xhtml"><div xmlns="http://www.w3.org/1999/xhtml">History of the &lt;blink&gt; tag</div></summary>\n</entry>\n</feed>',
        checks: [["items.0.@summary", "History of the <blink> tag"]],
        differs: "titles, descriptions and notices are plain text",
    },
    {
        name: "atom10/entry_summary_text_plain.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n  <summary type="text">Example Atom</summary>\n</entry>\n</feed>',
        checks: [["items.0.@summary", "Example Atom"]],
    },
    {
        name: "atom10/entry_title.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n  <title>Example Atom</title>\n</entry>\n</feed>',
        checks: [["items.0.title", "Example Atom"]],
    },
    {
        name: "atom10/entry_title_base64.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n  <title type="application/octet-stream">\n    RXhhbXBsZSA8Yj5BdG9tPC9iPg==\n  </title>\n</entry>\n</feed>',
        checks: [["items.0.title"]],
        differs:
            "base64 content of a type that is not text, html or xhtml is not read",
    },
    {
        name: "atom10/entry_title_base64_2.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n<title type="application/octet-stream">\nPHA+SGlzdG9yeSBvZiB0aGUgJmx0O2JsaW5rJmd0OyB0YWc8L3A+\n</title>\n</entry>\n</feed>',
        checks: [["items.0.title"]],
        differs:
            "base64 content of a type that is not text, html or xhtml is not read",
    },
    {
        name: "atom10/entry_title_content_value.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n  <title>Example Atom</title>\n</entry>\n</feed>',
        checks: [["items.0.title", "Example Atom"]],
    },
    {
        name: "atom10/entry_title_escaped_markup.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n  <title type="html">Example &lt;b&gt;Atom&lt;/b&gt;</title>\n</entry>\n</feed>',
        checks: [["items.0.title", "Example Atom"]],
        differs: "titles, descriptions and notices are plain text",
    },
    {
        name: "atom10/entry_title_inline_markup.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n  <title type="xhtml"><div xmlns="http://www.w3.org/1999/xhtml">Example <b>Atom</b></div></title>\n</entry>\n</feed>',
        checks: [["items.0.title", "Example Atom"]],
        differs: "titles, descriptions and notices are plain text",
    },
    {
        name: "atom10/entry_title_inline_markup_2.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n  <title type="xhtml"><div xmlns="http://www.w3.org/1999/xhtml">History of the &lt;blink&gt; tag</div></title>\n</entry>\n</feed>',
        checks: [["items.0.title", "History of the <blink> tag"]],
        differs: "titles, descriptions and notices are plain text",
    },
    {
        name: "atom10/entry_title_text_plain.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n  <title type="text">Example Atom</title>\n</entry>\n</feed>',
        checks: [["items.0.title", "Example Atom"]],
    },
    {
        name: "atom10/entry_title_text_plain_brackets.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n  <title type="text">History of the &lt;blink&gt; tag</title>\n</entry>\n</feed>',
        checks: [["items.0.title", "History of the <blink> tag"]],
    },
    {
        name: "atom10/entry_title_type_empty-no-crash.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n  <title type="">evil</title>\n</entry>\n</feed>',
        checks: [["items.0.title", "evil"]],
    },
    {
        name: "atom10/feed_author_email.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n  <author>\n    <name>Example author</name>\n    <email>me@example.com</email>\n    <uri>http://example.com/</uri>\n  </author>\n</feed>',
        checks: [["authors.0.email", "me@example.com"]],
    },
    {
        name: "atom10/feed_author_map_author.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n  <author>\n    <name>Example author</name>\n    <email>me@example.com</email>\n    <uri>http://example.com/</uri>\n  </author>\n</feed>',
        checks: [["@author", "Example author (me@example.com)"]],
    },
    {
        name: "atom10/feed_author_map_author_2.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n  <author>\n    <name>Example author</name>\n    <uri>http://example.com/</uri>\n  </author>\n</feed>',
        checks: [["@author", "Example author"]],
    },
    {
        name: "atom10/feed_author_name.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n  <author>\n    <name>Example author</name>\n    <email>me@example.com</email>\n    <uri>http://example.com/</uri>\n  </author>\n</feed>',
        checks: [["authors.0.name", "Example author"]],
    },
    {
        name: "atom10/feed_author_uri.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n  <author>\n    <name>Example author</name>\n    <email>me@example.com</email>\n    <uri>http://example.com/</uri>\n  </author>\n</feed>',
        checks: [["authors.0.url", "http://example.com/"]],
    },
    {
        name: "atom10/feed_author_url.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n  <author>\n    <name>Example author</name>\n    <email>me@example.com</email>\n    <url>http://example.com/</url>\n  </author>\n</feed>',
        checks: [["authors.0.url"]],
        differs: "the url element of an author is Atom 0.3; Atom 1.0 has uri",
    },
    {
        name: "atom10/feed_authors_email.xml",
        xml: '<?xml version="1.0" encoding="utf-8"?>\n<feed xmlns="http://www.w3.org/2005/Atom">\n  <author>\n    <email>one@one.com</email>\n  </author>\n  <author>\n    <email>two@two.com</email>\n  </author>\n</feed>',
        checks: [
            ["authors.0.email", "one@one.com"],
            ["authors.1.email", "two@two.com"],
        ],
    },
    {
        name: "atom10/feed_authors_name.xml",
        xml: '<?xml version="1.0" encoding="utf-8"?>\n<feed xmlns="http://www.w3.org/2005/Atom">\n  <author>\n    <name>one</name>\n  </author>\n  <author>\n    <name>two</name>\n  </author>\n</feed>',
        checks: [
            ["authors.0.name", "one"],
            ["authors.1.name", "two"],
        ],
    },
    {
        name: "atom10/feed_authors_uri.xml",
        xml: '<?xml version="1.0" encoding="utf-8"?>\n<feed xmlns="http://www.w3.org/2005/Atom">\n  <author>\n    <uri>http://one.com/</uri>\n  </author>\n  <author>\n    <uri>http://two.com/</uri>\n  </author>\n</feed>',
        checks: [
            ["authors.0.url", "http://one.com/"],
            ["authors.1.url", "http://two.com/"],
        ],
    },
    {
        name: "atom10/feed_authors_url.xml",
        xml: '<?xml version="1.0" encoding="utf-8"?>\n<feed xmlns="http://www.w3.org/2005/Atom">\n  <author>\n    <url>http://one.com/</url>\n  </author>\n  <author>\n    <url>http://two.com/</url>\n  </author>\n</feed>',
        checks: [["authors.0.url"], ["authors.1.url"]],
        differs: "the url element of an author is Atom 0.3; Atom 1.0 has uri",
    },
    {
        name: "atom10/feed_generator.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n  <generator uri="http://example.com/" version="2.65">Example generator</generator>\n</feed>',
        checks: [["generator", "Example generator"]],
    },
    {
        name: "atom10/feed_icon.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n  <icon>http://example.com/favicon.ico</icon>\n</feed>',
        checks: [["icon", "http://example.com/favicon.ico"]],
    },
    {
        name: "atom10/feed_id.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n  <id>http://example.com/</id>\n</feed>',
        checks: [["id", "http://example.com/"]],
    },
    {
        name: "atom10/feed_link_alternate_map_link.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n  <link rel="alternate" type="text/html" href="http://www.example.com/"/>\n</feed>',
        checks: [["url", "http://www.example.com/"]],
    },
    {
        name: "atom10/feed_link_alternate_map_link_2.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n  <link rel="alternate" type="application/xhtml+xml" href="http://www.example.com/"/>\n</feed>',
        checks: [["url", "http://www.example.com/"]],
    },
    {
        name: "atom10/feed_logo.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n  <logo>http://example.com/logo.jpg</logo>\n</feed>',
        checks: [["image", "http://example.com/logo.jpg"]],
    },
    {
        name: "atom10/feed_rights.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n  <rights>Example Atom</rights>\n</feed>',
        checks: [["copyright", "Example Atom"]],
    },
    {
        name: "atom10/feed_rights_base64.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n  <rights type="application/octet-stream">\n    RXhhbXBsZSA8Yj5BdG9tPC9iPg==\n  </rights>\n</feed>',
        checks: [["copyright"]],
        differs:
            "base64 content of a type that is not text, html or xhtml is not read",
    },
    {
        name: "atom10/feed_rights_base64_2.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<rights type="application/octet-stream">\nPHA+SGlzdG9yeSBvZiB0aGUgJmx0O2JsaW5rJmd0OyB0YWc8L3A+\n</rights>\n</feed>',
        checks: [["copyright"]],
        differs:
            "base64 content of a type that is not text, html or xhtml is not read",
    },
    {
        name: "atom10/feed_rights_content_value.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n  <rights>Example Atom</rights>\n</feed>',
        checks: [["copyright", "Example Atom"]],
    },
    {
        name: "atom10/feed_rights_escaped_markup.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n  <rights type="html">Example &lt;b&gt;Atom&lt;/b&gt;</rights>\n</feed>',
        checks: [["copyright", "Example Atom"]],
        differs: "titles, descriptions and notices are plain text",
    },
    {
        name: "atom10/feed_rights_inline_markup.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n  <rights type="xhtml"><div xmlns="http://www.w3.org/1999/xhtml">Example <b>Atom</b></div></rights>\n</feed>',
        checks: [["copyright", "Example Atom"]],
        differs: "titles, descriptions and notices are plain text",
    },
    {
        name: "atom10/feed_rights_inline_markup_2.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n  <rights type="xhtml"><div xmlns="http://www.w3.org/1999/xhtml">History of the &lt;blink&gt; tag</div></rights>\n</feed>',
        checks: [["copyright", "History of the <blink> tag"]],
        differs: "titles, descriptions and notices are plain text",
    },
    {
        name: "atom10/feed_rights_text_plain.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n  <rights type="text">Example Atom</rights>\n</feed>',
        checks: [["copyright", "Example Atom"]],
    },
    {
        name: "atom10/feed_subtitle.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n  <subtitle>Example Atom</subtitle>\n</feed>',
        checks: [["description", "Example Atom"]],
    },
    {
        name: "atom10/feed_subtitle_base64.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n  <subtitle type="application/octet-stream">\n    RXhhbXBsZSA8Yj5BdG9tPC9iPg==\n  </subtitle>\n</feed>',
        checks: [["description"]],
        differs:
            "base64 content of a type that is not text, html or xhtml is not read",
    },
    {
        name: "atom10/feed_subtitle_base64_2.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<subtitle type="application/octet-stream">\nPHA+SGlzdG9yeSBvZiB0aGUgJmx0O2JsaW5rJmd0OyB0YWc8L3A+\n</subtitle>\n</feed>',
        checks: [["description"]],
        differs:
            "base64 content of a type that is not text, html or xhtml is not read",
    },
    {
        name: "atom10/feed_subtitle_content_value.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n  <subtitle>Example Atom</subtitle>\n</feed>',
        checks: [["description", "Example Atom"]],
    },
    {
        name: "atom10/feed_subtitle_escaped_markup.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n  <subtitle type="html">Example &lt;b&gt;Atom&lt;/b&gt;</subtitle>\n</feed>',
        checks: [["description", "Example Atom"]],
        differs: "titles, descriptions and notices are plain text",
    },
    {
        name: "atom10/feed_subtitle_inline_markup.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n  <subtitle type="xhtml"><div xmlns="http://www.w3.org/1999/xhtml">Example <b>Atom</b></div></subtitle>\n</feed>',
        checks: [["description", "Example Atom"]],
        differs: "titles, descriptions and notices are plain text",
    },
    {
        name: "atom10/feed_subtitle_inline_markup_2.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n  <subtitle type="xhtml"><div xmlns="http://www.w3.org/1999/xhtml">History of the &lt;blink&gt; tag</div></subtitle>\n</feed>',
        checks: [["description", "History of the <blink> tag"]],
        differs: "titles, descriptions and notices are plain text",
    },
    {
        name: "atom10/feed_subtitle_text_plain.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n  <subtitle type="text">Example Atom</subtitle>\n</feed>',
        checks: [["description", "Example Atom"]],
    },
    {
        name: "atom10/feed_title.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n  <title>Example Atom</title>\n</feed>',
        checks: [["title", "Example Atom"]],
    },
    {
        name: "atom10/feed_title_base64.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n  <title type="application/octet-stream">\n    RXhhbXBsZSA8Yj5BdG9tPC9iPg==\n  </title>\n</feed>',
        checks: [["title", ""]],
        differs:
            "base64 content of a type that is not text, html or xhtml is not read",
    },
    {
        name: "atom10/feed_title_base64_2.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<title type="application/octet-stream">\nPHA+SGlzdG9yeSBvZiB0aGUgJmx0O2JsaW5rJmd0OyB0YWc8L3A+\n</title>\n</feed>',
        checks: [["title", ""]],
        differs:
            "base64 content of a type that is not text, html or xhtml is not read",
    },
    {
        name: "atom10/feed_title_content_value.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n  <title>Example Atom</title>\n</feed>',
        checks: [["title", "Example Atom"]],
    },
    {
        name: "atom10/feed_title_escaped_markup.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n  <title type="html">Example &lt;b&gt;Atom&lt;/b&gt;</title>\n</feed>',
        checks: [["title", "Example Atom"]],
        differs: "titles, descriptions and notices are plain text",
    },
    {
        name: "atom10/feed_title_inline_markup.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n  <title type="xhtml"><div xmlns="http://www.w3.org/1999/xhtml">Example <b>Atom</b></div></title>\n</feed>',
        checks: [["title", "Example Atom"]],
        differs: "titles, descriptions and notices are plain text",
    },
    {
        name: "atom10/feed_title_inline_markup_2.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n  <title type="xhtml"><div xmlns="http://www.w3.org/1999/xhtml">History of the &lt;blink&gt; tag</div></title>\n</feed>',
        checks: [["title", "History of the <blink> tag"]],
        differs: "titles, descriptions and notices are plain text",
    },
    {
        name: "atom10/feed_title_text_plain.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n  <title type="text">Example Atom</title>\n</feed>',
        checks: [["title", "Example Atom"]],
    },
    {
        name: "atom10/missing_quote_in_attr.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n  <title type="html"><![CDATA[<a href=http://example.com/">example</a>]]></title>\n</feed>',
        checks: [["title", "example"]],
        differs: "titles, descriptions and notices are plain text",
    },
    {
        name: "atom10/qna.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n\t  <title type="html">Q&amp;A session</title>\n</entry>\n</feed>',
        checks: [["items.0.title", "Q&A session"]],
        differs: "titles, descriptions and notices are plain text",
    },
    {
        name: "atom10/quote_in_attr.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n  <title type="xhtml"><div xmlns="http://www.w3.org/1999/xhtml"><a title=\'"test"\'>test</a></div></title>\n</feed>',
        checks: [["title", "test"]],
        differs: "titles, descriptions and notices are plain text",
    },
    {
        name: "atom10/relative_uri.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n  <title type="xhtml" xml:base="http://example.com/test/"><div xmlns="http://www.w3.org/1999/xhtml">Example <a href="test.html">test</a></div></title>\n</feed>',
        checks: [["title", "Example test"]],
        differs: "titles, descriptions and notices are plain text",
    },
    {
        name: "atom10/relative_uri_inherit.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom" xml:base="http://example.com/test/">\n  <title type="xhtml"><div xmlns="http://www.w3.org/1999/xhtml">Example <a href="test.html">test</a></div></title>\n</feed>',
        checks: [["title", "Example test"]],
        differs: "titles, descriptions and notices are plain text",
    },
    {
        name: "atom10/relative_uri_inherit_2.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom" xml:base="http://example.com/parent/">\n  <title type="xhtml" xml:base="http://example.com/test/"><div xmlns="http://www.w3.org/1999/xhtml">Example <a href="test.html">test</a></div></title>\n</feed>',
        checks: [["title", "Example test"]],
        differs: "titles, descriptions and notices are plain text",
    },
    {
        name: "atom10/tag_in_attr.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n  <title type="html"><![CDATA[<img src="http://example.com/cat-dog.jpg" alt="cat<br />dog">]]></title>\n</feed>',
        checks: [["title", ""]],
        differs: "titles, descriptions and notices are plain text",
    },
    {
        name: "rdf/rdf_channel_description.xml",
        xml: '<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns="http://purl.org/rss/1.0/">\n<channel rdf:about="http://example.com/index.rdf">\n  <description>Example description</description>\n</channel>\n</rdf:RDF>',
        checks: [["description", "Example description"]],
    },
    {
        name: "rdf/rdf_channel_link.xml",
        xml: '<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns="http://purl.org/rss/1.0/">\n<channel rdf:about="http://example.com/index.rdf">\n  <link>http://example.com/</link>\n</channel>\n</rdf:RDF>',
        checks: [["url", "http://example.com/"]],
    },
    {
        name: "rdf/rdf_channel_title.xml",
        xml: '<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns="http://purl.org/rss/1.0/">\n<channel rdf:about="http://example.com/index.rdf">\n  <title>Example feed</title>\n</channel>\n</rdf:RDF>',
        checks: [["title", "Example feed"]],
    },
    {
        name: "rdf/rdf_item_description.xml",
        xml: '<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns="http://purl.org/rss/1.0/">\n<channel rdf:about="http://example.com/index.rdf">\n  <items>\n    <rdf:Seq>\n      <rdf:li resource="http://example.com/1"/>\n    </rdf:Seq>\n  </items>\n</channel>\n<item rdf:about="http://example.com/1">\n  <description>Example description</description>\n</item>\n</rdf:RDF>',
        checks: [["items.0.@summary", "Example description"]],
    },
    {
        name: "rdf/rdf_item_link.xml",
        xml: '<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns="http://purl.org/rss/1.0/">\n<channel rdf:about="http://example.com/index.rdf">\n  <items>\n    <rdf:Seq>\n      <rdf:li resource="http://example.com/1"/>\n    </rdf:Seq>\n  </items>\n</channel>\n<item rdf:about="http://example.com/1">\n  <link>http://example.com/1</link>\n</item>\n</rdf:RDF>',
        checks: [["items.0.url", "http://example.com/1"]],
    },
    {
        name: "rdf/rdf_item_rdf_about.xml",
        xml: '<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns="http://purl.org/rss/1.0/">\n<channel rdf:about="http://example.com/index.rdf">\n  <items>\n    <rdf:Seq>\n      <rdf:li resource="http://example.org/1"/>\n    </rdf:Seq>\n  </items>\n</channel>\n<item rdf:about="http://example.org/1">\n</item>\n</rdf:RDF>',
        checks: [["items.0.id", "http://example.org/1"]],
    },
    {
        name: "rdf/rdf_item_title.xml",
        xml: '<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns="http://purl.org/rss/1.0/">\n<channel rdf:about="http://example.com/index.rdf">\n  <items>\n    <rdf:Seq>\n      <rdf:li resource="http://example.com/1"/>\n    </rdf:Seq>\n  </items>\n</channel>\n<item rdf:about="http://example.com/1">\n  <title>Example title</title>\n</item>\n</rdf:RDF>',
        checks: [["items.0.title", "Example title"]],
    },
    {
        name: "rdf/rss090_channel_title.xml",
        xml: '<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns="http://my.netscape.com/rdf/simple/0.9/">\n<channel>\n<title>Example title</title>\n</channel>\n<item>\n<title>Item title</title>\n</item>\n</rdf:RDF>',
        checks: [["title", "Example title"]],
    },
    {
        name: "rdf/rss090_item_title.xml",
        xml: '<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns="http://my.netscape.com/rdf/simple/0.9/">\n<channel>\n<title>Example title</title>\n</channel>\n<item>\n<title>Item title</title>\n</item>\n</rdf:RDF>',
        checks: [["items.0.title", "Item title"]],
    },
    {
        name: "itunes/itunes_channel_block.xml",
        xml: '<rss xmlns:itunes="http://www.itunes.com/DTDs/Podcast-1.0.dtd">\n<channel>\n  <itunes:block>yes</itunes:block>\n</channel>\n</rss>',
        checks: [["podcast.isBlocked", true]],
    },
    {
        name: "itunes/itunes_channel_block_false.xml",
        xml: '<rss xmlns:itunes="http://www.itunes.com/DTDs/Podcast-1.0.dtd">\n<channel>\n  <itunes:block>false</itunes:block>\n</channel>\n</rss>',
        checks: [["podcast.isBlocked", false]],
    },
    {
        name: "itunes/itunes_channel_block_no.xml",
        xml: '<rss xmlns:itunes="http://www.itunes.com/DTDs/Podcast-1.0.dtd">\n<channel>\n  <itunes:block>no</itunes:block>\n</channel>\n</rss>',
        checks: [["podcast.isBlocked", false]],
    },
    {
        name: "itunes/itunes_channel_block_true.xml",
        xml: '<rss xmlns:itunes="http://www.itunes.com/DTDs/Podcast-1.0.dtd">\n<channel>\n  <itunes:block>true</itunes:block>\n</channel>\n</rss>',
        checks: [["podcast.isBlocked", false]],
    },
    {
        name: "itunes/itunes_channel_block_uppercase.xml",
        xml: '<rss xmlns:itunes="http://www.itunes.com/DTDs/Podcast-1.0.dtd">\n<channel>\n  <itunes:block>YES</itunes:block>\n</channel>\n</rss>',
        checks: [["podcast.isBlocked", true]],
        differs: "yes counts in any case and with spaces around it",
    },
    {
        name: "itunes/itunes_channel_block_whitespace.xml",
        xml: '<rss xmlns:itunes="http://www.itunes.com/DTDs/Podcast-1.0.dtd">\n<channel>\n  <itunes:block> yes </itunes:block>\n</channel>\n</rss>',
        checks: [["podcast.isBlocked", true]],
        differs: "yes counts in any case and with spaces around it",
    },
    {
        name: "itunes/itunes_channel_explicit.xml",
        xml: '<rss xmlns:itunes="http://www.itunes.com/DTDs/Podcast-1.0.dtd">\n<channel>\n  <itunes:explicit>yes</itunes:explicit>\n</channel>\n</rss>',
        checks: [["podcast.isExplicit", true]],
    },
    {
        name: "itunes/itunes_channel_image.xml",
        xml: '<rss xmlns:itunes="http://www.itunes.com/DTDs/Podcast-1.0.dtd">\n<channel>\n  <itunes:image href="http://example.com/logo.jpg"></itunes:image>\n</channel>\n</rss>',
        checks: [["image", "http://example.com/logo.jpg"]],
    },
    {
        name: "itunes/itunes_channel_image_no_href.xml",
        xml: '<rss xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd" version="2.0"> \n<channel> \n<image>\n  <url>http://i.INVALID/i.gif</url> \n</image>\n<itunes:image></itunes:image>\n</channel> \n</rss>',
        checks: [["image", "http://i.INVALID/i.gif"]],
    },
    {
        name: "itunes/itunes_channel_image_url.xml",
        xml: '<rss xmlns:itunes="http://www.itunes.com/DTDs/Podcast-1.0.dtd">\n<channel>\n  <itunes:image url="http://a.b/i.png"></itunes:image>\n</channel>\n</rss>',
        checks: [["image"]],
        differs: "only the href of itunes:image is a picture",
    },
    {
        name: "itunes/itunes_channel_link_image.xml",
        xml: '<rss xmlns:itunes="http://www.itunes.com/DTDs/Podcast-1.0.dtd">\n<channel>\n  <itunes:link rel="image" href="http://example.com/logo.jpg"></itunes:link>\n</channel>\n</rss>',
        checks: [["image"]],
        differs: "only the href of itunes:image is a picture",
    },
    {
        name: "itunes/itunes_channel_subtitle.xml",
        xml: '<rss xmlns:itunes="http://www.itunes.com/DTDs/Podcast-1.0.dtd">\n<channel>\n  <itunes:subtitle>Example subtitle</itunes:subtitle>\n</channel>\n</rss>',
        checks: [["description"]],
        differs:
            "itunes:subtitle and itunes:summary of a channel are not its description",
    },
    {
        name: "itunes/itunes_channel_summary.xml",
        xml: '<rss xmlns:itunes="http://www.itunes.com/DTDs/Podcast-1.0.dtd">\n<channel>\n  <itunes:summary>Example summary</itunes:summary>\n</channel>\n</rss>',
        checks: [["description"]],
        differs:
            "itunes:subtitle and itunes:summary of a channel are not its description",
    },
    {
        name: "itunes/itunes_core_element_uppercase.xml",
        xml: '<rss xmlns:itunes="http://www.itunes.com/DTDs/Podcast-1.0.dtd">\n<channel>\n<TiTlE>Example title</TiTlE>\n</channel>\n</rss>',
        checks: [["title", ""]],
        differs: "element names keep their case, as XML asks",
    },
    {
        name: "itunes/itunes_item_author_map_author.xml",
        xml: '<rss xmlns:itunes="http://www.itunes.com/DTDs/Podcast-1.0.dtd">\n<channel>\n<item>\n  <itunes:author>Mark Pilgrim</itunes:author>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.@author", "Mark Pilgrim"]],
    },
    {
        name: "itunes/itunes_item_block.xml",
        xml: '<rss xmlns:itunes="http://www.itunes.com/DTDs/Podcast-1.0.dtd">\n<channel>\n<item>\n  <itunes:block>yes</itunes:block>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.episode.isBlocked", true]],
    },
    {
        name: "itunes/itunes_item_block_false.xml",
        xml: '<rss xmlns:itunes="http://www.itunes.com/DTDs/Podcast-1.0.dtd">\n<channel>\n<item>\n  <itunes:block>false</itunes:block>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.episode.isBlocked", false]],
    },
    {
        name: "itunes/itunes_item_block_no.xml",
        xml: '<rss xmlns:itunes="http://www.itunes.com/DTDs/Podcast-1.0.dtd">\n<channel>\n<item>\n  <itunes:block>no</itunes:block>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.episode.isBlocked", false]],
    },
    {
        name: "itunes/itunes_item_block_true.xml",
        xml: '<rss xmlns:itunes="http://www.itunes.com/DTDs/Podcast-1.0.dtd">\n<channel>\n<item>\n  <itunes:block>true</itunes:block>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.episode.isBlocked", false]],
    },
    {
        name: "itunes/itunes_item_block_uppercase.xml",
        xml: '<rss xmlns:itunes="http://www.itunes.com/DTDs/Podcast-1.0.dtd">\n<channel>\n<item>\n  <itunes:block>YES</itunes:block>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.episode.isBlocked", true]],
        differs: "yes counts in any case and with spaces around it",
    },
    {
        name: "itunes/itunes_item_block_whitespace.xml",
        xml: '<rss xmlns:itunes="http://www.itunes.com/DTDs/Podcast-1.0.dtd">\n<channel>\n<item>\n  <itunes:block> yes </itunes:block>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.episode.isBlocked", true]],
        differs: "yes counts in any case and with spaces around it",
    },
    {
        name: "itunes/itunes_item_explicit.xml",
        xml: '<rss xmlns:itunes="http://www.itunes.com/DTDs/Podcast-1.0.dtd">\n<channel>\n<item>\n  <itunes:explicit>yes</itunes:explicit>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.episode.isExplicit", true]],
    },
    {
        name: "itunes/itunes_item_image.xml",
        xml: '<rss xmlns:itunes="http://www.itunes.com/DTDs/Podcast-1.0.dtd">\n<channel>\n<item>\n  <itunes:image href="http://example.com/logo.jpg"></itunes:image>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.image", "http://example.com/logo.jpg"]],
    },
    {
        name: "itunes/itunes_item_image_url.xml",
        xml: '<rss xmlns:itunes="http://www.itunes.com/DTDs/Podcast-1.0.dtd">\n<channel>\n<item>\n  <itunes:image url="http://a.b/i.png"></itunes:image>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.image"]],
        differs: "only the href of itunes:image is a picture",
    },
    {
        name: "itunes/itunes_item_link_image.xml",
        xml: '<rss xmlns:itunes="http://www.itunes.com/DTDs/Podcast-1.0.dtd">\n<channel>\n<item>\n  <itunes:link rel="image" href="http://example.com/logo.jpg"></itunes:link>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.image"]],
        differs: "only the href of itunes:image is a picture",
    },
    {
        name: "itunes/itunes_item_summary.xml",
        xml: '<rss xmlns:itunes="http://www.itunes.com/DTDs/Podcast-1.0.dtd">\n<channel>\n<item>\n  <itunes:summary>Example summary</itunes:summary>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.@summary", "Example summary"]],
    },
    {
        name: "itunes/itunes_namespace.xml",
        xml: '<rss xmlns:itunes="http://www.itunes.com/DTDs/Podcast-1.0.dtd">\n<channel>\n  <itunes:block>yes</itunes:block>\n</channel>\n</rss>',
        checks: [["podcast.isBlocked", true]],
    },
    {
        name: "itunes/itunes_namespace_example.xml",
        xml: '<rss xmlns:itunes="http://example.com/DTDs/Podcast-1.0.dtd">\n<channel>\n  <itunes:block>yes</itunes:block>\n</channel>\n</rss>',
        checks: [["podcast.isBlocked"]],
        differs:
            "a namespace address that is not the iTunes one is another namespace",
    },
    {
        name: "itunes/itunes_namespace_lowercase.xml",
        xml: '<rss xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd">\n<channel>\n  <itunes:block>yes</itunes:block>\n</channel>\n</rss>',
        checks: [["podcast.isBlocked", true]],
    },
    {
        name: "itunes/itunes_namespace_uppercase.xml",
        xml: '<rss xmlns:itunes="HTTP://WWW.ITUNES.COM/DTDS/PODCAST-1.0.DTD">\n<channel>\n  <itunes:block>yes</itunes:block>\n</channel>\n</rss>',
        checks: [["podcast.isBlocked", true]],
    },
    {
        name: "base/http_channel_link_base_docuri.xml",
        xml: '<rss version="2.0">\n<channel>\n<link>/relative/uri</link>\n</channel>\n</rss>',
        url: "http://127.0.0.1:8097/tests/wellformed/base/http_channel_link_base_docuri.xml",
        checks: [["url", "http://127.0.0.1:8097/relative/uri"]],
    },
    {
        name: "base/http_item_body_base_docuri.xml",
        xml: '<rss version="2.0">\n<channel>\n<item>\n<body><a href="/relative/uri">click here</a></body>\n</item>\n</channel>\n</rss>',
        url: "http://127.0.0.1:8097/tests/wellformed/base/http_item_body_base_docuri.xml",
        checks: [["items.0.@content"]],
        differs: "links inside HTML are not changed",
    },
    {
        name: "base/http_item_comments_base_docuri.xml",
        xml: '<rss version="2.0">\n<channel>\n<item>\n<comments>/relative/uri</comments>\n</item>\n</channel>\n</rss>',
        url: "http://127.0.0.1:8097/tests/wellformed/base/http_item_comments_base_docuri.xml",
        checks: [["items.0.commentsUrl", "http://127.0.0.1:8097/relative/uri"]],
    },
    {
        name: "base/http_item_content_encoded_base_docuri.xml",
        xml: '<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/">\n<channel>\n<item>\n<content:encoded>&lt;a href="/relative/uri">click here&lt;/a></content:encoded>\n</item>\n</channel>\n</rss>',
        url: "http://127.0.0.1:8097/tests/wellformed/base/http_item_content_encoded_base_docuri.xml",
        checks: [
            ["items.0.@content", '<a href="/relative/uri">click here</a>'],
        ],
        differs: "links inside HTML are not changed",
    },
    {
        name: "base/http_item_description_base_docuri.xml",
        xml: '<rss version="2.0">\n<channel>\n<item>\n<description>&lt;a href="/relative/uri">click here&lt;/a></description>\n</item>\n</channel>\n</rss>',
        url: "http://127.0.0.1:8097/tests/wellformed/base/http_item_description_base_docuri.xml",
        checks: [
            ["items.0.@summary", '<a href="/relative/uri">click here</a>'],
        ],
        differs: "links inside HTML are not changed",
    },
    {
        name: "base/http_item_description_spaces.xml",
        xml: '<rss version="2.0">\n<channel>\n<item>\n<description>&lt;a href=" /relative/uri ">click here&lt;/a></description>\n</item>\n</channel>\n</rss>',
        url: "http://127.0.0.1:8097/tests/wellformed/base/http_item_description_spaces.xml",
        checks: [
            ["items.0.@summary", '<a href=" /relative/uri ">click here</a>'],
        ],
        differs: "links inside HTML are not changed",
    },
    {
        name: "base/http_item_fullitem_base_docuri.xml",
        xml: '<rss version="2.0">\n<channel>\n<item>\n<fullitem>&lt;a href="/relative/uri">click here&lt;/a></fullitem>\n</item>\n</channel>\n</rss>',
        url: "http://127.0.0.1:8097/tests/wellformed/base/http_item_fullitem_base_docuri.xml",
        checks: [["items.0.@content"]],
        differs: "links inside HTML are not changed",
    },
    {
        name: "base/http_item_link_base_docuri.xml",
        xml: '<rss version="2.0">\n<channel>\n<item>\n<link>/relative/uri</link>\n</item>\n</channel>\n</rss>',
        url: "http://127.0.0.1:8097/tests/wellformed/base/http_item_link_base_docuri.xml",
        checks: [["items.0.url", "http://127.0.0.1:8097/relative/uri"]],
    },
    {
        name: "base/http_item_xhtml_body_base_docuri.xml",
        xml: '<rss version="2.0">\n<channel>\n<item>\n<body xmlns="http://www.w3.org/1999/xhtml"><a href="/relative/uri">click here</a></body>\n</item>\n</channel>\n</rss>',
        url: "http://127.0.0.1:8097/tests/wellformed/base/http_item_xhtml_body_base_docuri.xml",
        checks: [["items.0.@content"]],
        differs: "links inside HTML are not changed",
    },
    {
        name: "base/rel_uri_with_unicode_character.xml",
        xml: '<rss xmlns:content="http://purl.org/rss/1.0/modules/content/" xml:base="http://any.test/">\n<channel>\n<item>\n    <content:encoded>&lt;a href=&quot;&#192;&quot;&gt;uri&lt;/a&gt;</content:encoded>\n</item>\n</channel>\n</rss>',
        checks: [["items.0.@content", '<a href="À">uri</a>']],
        differs: "links inside HTML are not changed",
    },
    {
        name: "namespace/atommathml.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry xmlns:xlink="http://www.w3.org/1999/xlink">\n<content type="xhtml"><div xmlns="http://www.w3.org/1999/xhtml"><math xmlns="http://www.w3.org/1998/Math/MathML"><mrow xlink:type="simple" xlink:show="replace" xlink:href="http://golem.ph.utexas.edu"><mrow><mi>a</mi><mo>+</mo><mi>b</mi></mrow></mrow></math></div></content>\n</entry>\n</feed>',
        checks: [
            [
                "items.0.@summary",
                '<math xmlns="http://www.w3.org/1998/Math/MathML"><mrow xlink:type="simple" xlink:show="replace" xlink:href="http://golem.ph.utexas.edu"><mrow><mi>a</mi><mo>+</mo><mi>b</mi></mrow></mrow></math>',
            ],
        ],
        differs:
            "HTML is not sanitized or rewritten, so it is spelled as the feed has it",
    },
    {
        name: "namespace/atomsvg.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:svg="http://www.w3.org/2000/svg">\n<content type="xhtml"><div xmlns="http://www.w3.org/1999/xhtml"><svg:svg version="1.1" baseProfile="full" width="300px" height="200px"><svg:circle cx="150px" cy="100px" r="50px" fill="#ff0000" stroke="#000000" stroke-width="5px"/></svg:svg></div></content>\n</entry>\n</feed>',
        checks: [
            [
                "items.0.@summary",
                '<svg version="1.1" baseProfile="full" width="300px" height="200px"><circle cx="150px" cy="100px" r="50px" fill="#ff0000" stroke="#000000" stroke-width="5px"></circle></svg>',
            ],
        ],
        differs:
            "HTML is not sanitized or rewritten, so it is spelled as the feed has it",
    },
    {
        name: "namespace/atomsvgdesc.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n<content type="xhtml"><div xmlns="http://www.w3.org/1999/xhtml"><svg version="1.1" baseProfile="full" width="300px" height="200px" xmlns="http://www.w3.org/2000/svg"><desc><abbr>foo</abbr></desc><circle cx="150px" cy="100px" r="50px" fill="#ff0000" stroke="#000000" stroke-width="5px"/></svg></div></content>\n</entry>\n</feed>',
        checks: [
            [
                "items.0.@summary",
                '<svg version="1.1" baseProfile="full" width="300px" height="200px" xmlns="http://www.w3.org/2000/svg"><desc><abbr>foo</abbr></desc><circle cx="150px" cy="100px" r="50px" fill="#ff0000" stroke="#000000" stroke-width="5px"></circle></svg>',
            ],
        ],
        differs:
            "HTML is not sanitized or rewritten, so it is spelled as the feed has it",
    },
    {
        name: "namespace/atomsvgtitle.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry>\n<content type="xhtml"><div xmlns="http://www.w3.org/1999/xhtml"><svg version="1.1" baseProfile="full" width="300px" height="200px" xmlns="http://www.w3.org/2000/svg"><title>foo</title><circle cx="150px" cy="100px" r="50px" fill="#ff0000" stroke="#000000" stroke-width="5px"/></svg></div></content>\n</entry>\n</feed>',
        checks: [
            [
                "items.0.@summary",
                '<svg version="1.1" baseProfile="full" width="300px" height="200px" xmlns="http://www.w3.org/2000/svg"><title>foo</title><circle cx="150px" cy="100px" r="50px" fill="#ff0000" stroke="#000000" stroke-width="5px"></circle></svg>',
            ],
        ],
        differs:
            "HTML is not sanitized or rewritten, so it is spelled as the feed has it",
    },
    {
        name: "namespace/atomxlink.xml",
        xml: '<feed xmlns="http://www.w3.org/2005/Atom">\n<entry xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:svg="http://www.w3.org/2000/svg">\n<content type="xhtml"><div xmlns="http://www.w3.org/1999/xhtml"><svg:svg version="1.1" baseProfile="full" width="300px" height="200px"><svg:a xlink:href="http://example.com/"><svg:circle cx="150px" cy="100px" r="50px" fill="#ff0000" stroke="#000000" stroke-width="5px"/></svg:a></svg:svg></div></content>\n</entry>\n</feed>',
        checks: [
            [
                "items.0.@summary",
                '<svg version="1.1" baseProfile="full" width="300px" height="200px"><a xlink:href="http://example.com/"><circle cx="150px" cy="100px" r="50px" fill="#ff0000" stroke="#000000" stroke-width="5px"></circle></a></svg>',
            ],
        ],
        differs:
            "HTML is not sanitized or rewritten, so it is spelled as the feed has it",
    },
    {
        name: "namespace/rss2.0mathml.xml",
        xml: '<rss version="2.0">\n<channel>\n<item>\n<description>&lt;math xmlns=\'http://www.w3.org/1998/Math/MathML\'&gt;&lt;mrow xlink:type="simple" xlink:show="replace" xlink:href="http://golem.ph.utexas.edu"&gt;&lt;mrow&gt;&lt;mi&gt;a&lt;/mi&gt;&lt;mo&gt;+&lt;/mo&gt;&lt;mi&gt;b&lt;/mi&gt;&lt;/mrow&gt;&lt;/mrow&gt;&lt;/math&gt;</description>\n</item>\n</channel>\n</rss>',
        checks: [
            [
                "items.0.@summary",
                '<math xmlns=\'http://www.w3.org/1998/Math/MathML\'><mrow xlink:type="simple" xlink:show="replace" xlink:href="http://golem.ph.utexas.edu"><mrow><mi>a</mi><mo>+</mo><mi>b</mi></mrow></mrow></math>',
            ],
        ],
        differs:
            "HTML is not sanitized or rewritten, so it is spelled as the feed has it",
    },
    {
        name: "namespace/rss2.0svg.xml",
        xml: '<rss version="2.0">\n<channel>\n<item>\n<description>&lt;svg version="1.1" baseProfile="full" width="300px" height="200px" xmlns="http://www.w3.org/2000/svg"&gt;&lt;circle cx="150px" cy="100px" r="50px" fill="#ff0000" stroke="#000000" stroke-width="5px" /&gt;&lt;/svg&gt;</description>\n</item>\n</channel>\n</rss>',
        checks: [
            [
                "items.0.@summary",
                '<svg version="1.1" baseProfile="full" width="300px" height="200px" xmlns="http://www.w3.org/2000/svg"><circle cx="150px" cy="100px" r="50px" fill="#ff0000" stroke="#000000" stroke-width="5px" /></svg>',
            ],
        ],
        differs:
            "HTML is not sanitized or rewritten, so it is spelled as the feed has it",
    },
    {
        name: "namespace/rss2.0svg5.xml",
        xml: '<rss version="2.0">\n<channel>\n<item>\n<description>&lt;svg version="1.1" baseProfile="full" width="300px" height="200px"&gt;&lt;circle cx="150px" cy="100px" r="50px" fill="#ff0000" stroke="#000000" stroke-width="5px" /&gt;&lt;/svg&gt;</description>\n</item>\n</channel>\n</rss>',
        checks: [
            [
                "items.0.@summary",
                '<svg version="1.1" baseProfile="full" width="300px" height="200px"><circle cx="150px" cy="100px" r="50px" fill="#ff0000" stroke="#000000" stroke-width="5px" /></svg>',
            ],
        ],
        differs:
            "HTML is not sanitized or rewritten, so it is spelled as the feed has it",
    },
    {
        name: "namespace/rss2.0svgtitle.xml",
        xml: '<rss version="2.0">\n<channel>\n<item>\n<description>&lt;svg version="1.1" baseProfile="full" width="300px" height="200px" xmlns="http://www.w3.org/2000/svg"&gt;&lt;title&gt;foo&lt;/title&gt;&lt;circle cx="150px" cy="100px" r="50px" fill="#ff0000" stroke="#000000" stroke-width="5px"/&gt;&lt;/svg&gt;</description>\n</item>\n</channel>\n</rss>',
        checks: [
            [
                "items.0.@summary",
                '<svg version="1.1" baseProfile="full" width="300px" height="200px" xmlns="http://www.w3.org/2000/svg"><title>foo</title><circle cx="150px" cy="100px" r="50px" fill="#ff0000" stroke="#000000" stroke-width="5px"/></svg>',
            ],
        ],
        differs:
            "HTML is not sanitized or rewritten, so it is spelled as the feed has it",
    },
    {
        name: "namespace/rss2.0xlink.xml",
        xml: '<rss version="2.0">\n<channel>\n<item>\n<description>&lt;svg version="1.1" baseProfile="full" width="300px" height="200px" xmlns="http://www.w3.org/2000/svg"&gt;&lt;a xlink:href="http://example.com/"&gt;&lt;circle cx="150px" cy="100px" r="50px" fill="#ff0000" stroke="#000000" stroke-width="5px" /&gt;&lt;/a&gt;&lt;/svg&gt;</description>\n</item>\n</channel>\n</rss>',
        checks: [
            [
                "items.0.@summary",
                '<svg version="1.1" baseProfile="full" width="300px" height="200px" xmlns="http://www.w3.org/2000/svg"><a xlink:href="http://example.com/"><circle cx="150px" cy="100px" r="50px" fill="#ff0000" stroke="#000000" stroke-width="5px" /></a></svg>',
            ],
        ],
        differs:
            "HTML is not sanitized or rewritten, so it is spelled as the feed has it",
    },
] as unknown as CaseType[];

/**
 * Reads a path such as `items.0.title`. `@summary` is the summary or else the
 * content, `@content` the content or else the summary, and `@author` the first
 * author as feedparser writes one.
 */
function readPath(feed: FeedType, path: string): unknown {
    const keys = path.split(".");
    const last = keys.pop()!;
    let value = feed as unknown as Record<string, unknown> | undefined;
    for (const key of keys) {
        value = value?.[key] as Record<string, unknown> | undefined;
    }
    const content = value?.["contentHtml"] ?? value?.["contentText"];
    if (last === "@summary") return value?.["summary"] ?? content;
    if (last === "@content") return content ?? value?.["summary"];
    if (last !== "@author") return value?.[last];
    const author = (value?.["authors"] as Record<string, string>[])?.[0];

    return author?.["name"] && author["email"]
        ? `${author["name"]} (${author["email"]})`
        : (author?.["name"] ?? author?.["email"]);
}

describe("feedparser cases", () => {
    it.each(cases)("$name", ({ xml, url, checks }) => {
        const result = parseFeed(
            url === undefined ? { text: xml } : { text: xml, url },
        );

        expect(result.success).toBe(true);
        if (!result.success) return;
        for (const [path, value] of checks) {
            expect([path, readPath(result.feed, path)]).toEqual([path, value]);
        }
    });

    it("reads the JSON Feed example", () => {
        const text = JSON.stringify({
            version: "https://jsonfeed.org/version/1",
            title: "My Example Feed",
            home_page_url: "https://example.org/",
            feed_url: "https://example.org/feed.json",
            icon: "https://example.org/feed.png",
            author: { name: "me" },
            items: [
                {
                    id: "2",
                    title: "post 2",
                    content_text: "This is a second item.",
                    url: "https://example.org/second-item",
                    attachments: [
                        {
                            url: "https://example.org/second-item-show.mp4",
                            mime_type: "video/mp4",
                            size_in_bytes: 12_000_000,
                        },
                    ],
                    tags: ["test", "JSON"],
                },
                {
                    id: "1",
                    author: { name: "you", url: "http://example.net/~you" },
                    content_html:
                        "<p>Hello, world!</p>\n\n<script>alert();</script>",
                    url: "https://example.org/initial-post",
                },
            ],
        });

        expect(parseFeed(text)).toEqual({
            success: true,
            format: "json",
            feed: {
                title: "My Example Feed",
                url: "https://example.org/",
                feedUrl: "https://example.org/feed.json",
                image: "https://example.org/feed.png",
                authors: [{ name: "me" }],
                items: [
                    {
                        id: "2",
                        url: "https://example.org/second-item",
                        title: "post 2",
                        contentText: "This is a second item.",
                        categories: ["test", "JSON"],
                        attachments: [
                            {
                                url: "https://example.org/second-item-show.mp4",
                                mimeType: "video/mp4",
                                sizeInBytes: 12_000_000,
                            },
                        ],
                    },
                    {
                        id: "1",
                        url: "https://example.org/initial-post",
                        contentHtml:
                            "<p>Hello, world!</p>\n\n<script>alert();</script>",
                        authors: [
                            { name: "you", url: "http://example.net/~you" },
                        ],
                    },
                ],
            },
        });
    });
});
