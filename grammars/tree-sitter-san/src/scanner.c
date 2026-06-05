// External scanner for tree-sitter-san.
//
// Job: consume the *raw body* of <script>...</script> and <style>...</style>
// without trying to parse it. Stops just before the closing </script> /
// </style> tag so the grammar can match it normally.
//
// Why external: regular tree-sitter rules can't lookahead arbitrarily for
// a multi-character closer that may not exist (unterminated block) without
// huge ambiguity costs.

#include "tree_sitter/parser.h"
#include <ctype.h>
#include <string.h>

// MUST match the order of `externals` in grammar.js.
enum TokenType {
    RAW_SCRIPT_TEXT,
    RAW_STYLE_TEXT,
};

void *tree_sitter_san_external_scanner_create(void) { return NULL; }
void tree_sitter_san_external_scanner_destroy(void *p) { (void)p; }
unsigned tree_sitter_san_external_scanner_serialize(void *p, char *b) {
    (void)p; (void)b; return 0;
}
void tree_sitter_san_external_scanner_deserialize(void *p, const char *b, unsigned n) {
    (void)p; (void)b; (void)n;
}

// Case-insensitive match of the upcoming input against `tag` (e.g. "script").
// Returns true if the lexer's current window starts with `</tag` followed by
// whitespace, '>' or '/'. Does NOT advance the lexer.
static bool peek_close_tag(TSLexer *lexer, const char *tag) {
    // We only get a single lookahead char at a time, so we can't peek a
    // whole substring without consuming. The strategy: when we see '<',
    // mark, then advance through "</tag" — if it matches, the caller has
    // already accepted everything up to (but not including) the '<' as
    // the raw text token. We rewind via end-of-token marker logic.
    //
    // tree-sitter's TSLexer doesn't support true rewind, but
    // mark_end() lets us declare "the token ends here" while continuing
    // to consume lookahead for matching purposes. That's exactly the
    // trick we use in scan() below; this helper is unused in the final
    // version and kept only as documentation. (Removing to avoid an
    // unused-function warning.)
    (void)lexer; (void)tag;
    return false;
}

// Consume bytes until just before a matching </script> or </style>.
// `tag` is lowercase, length `tag_len`.
static bool scan_raw_until_close(TSLexer *lexer, const char *tag, unsigned tag_len, enum TokenType result_token) {
    bool produced_any = false;

    // Mark the start: any chars consumed *before* the next mark_end() are
    // part of the raw_text token.
    for (;;) {
        if (lexer->eof(lexer)) {
            // Unterminated block: emit what we have if non-empty.
            if (produced_any) {
                lexer->result_symbol = result_token;
                return true;
            }
            return false;
        }

        if (lexer->lookahead == '<') {
            // Tentatively end the raw_text token here.
            lexer->mark_end(lexer);
            lexer->advance(lexer, false); // consume '<'

            if (lexer->lookahead != '/') {
                // Not a close tag — '<' is literal raw text. Re-include it.
                produced_any = true;
                lexer->mark_end(lexer);
                continue;
            }
            lexer->advance(lexer, false); // consume '/'

            // Compare tag name case-insensitively.
            unsigned i = 0;
            while (i < tag_len) {
                int c = lexer->lookahead;
                if (c < 0) break;
                char lc = (char)tolower(c);
                if (lc != tag[i]) break;
                lexer->advance(lexer, false);
                i++;
            }

            if (i == tag_len) {
                int c = lexer->lookahead;
                // After </tag must come whitespace, '>', or '/'. Otherwise
                // it's something like </scripted which is not our closer.
                if (c == '>' || c == '/' || c == ' ' || c == '\t' || c == '\r' || c == '\n') {
                    // mark_end already at the original '<'. Emit the token.
                    if (!produced_any) {
                        // Empty body, e.g. <script></script>. Don't emit
                        // an empty raw_text — let the grammar handle it
                        // via `optional($.raw_script_text)`.
                        return false;
                    }
                    lexer->result_symbol = result_token;
                    return true;
                }
            }

            // Not our close tag — keep going. Mark current position so the
            // partial </xyz we just walked into becomes part of raw text.
            produced_any = true;
            lexer->mark_end(lexer);
            continue;
        }

        lexer->advance(lexer, false);
        produced_any = true;
    }
}

bool tree_sitter_san_external_scanner_scan(void *payload, TSLexer *lexer, const bool *valid_symbols) {
    (void)payload;

    // Only one of the two should be valid at any given parse state — namely
    // immediately after the opening tag of the corresponding block.
    if (valid_symbols[RAW_SCRIPT_TEXT]) {
        return scan_raw_until_close(lexer, "script", 6, RAW_SCRIPT_TEXT);
    }
    if (valid_symbols[RAW_STYLE_TEXT]) {
        return scan_raw_until_close(lexer, "style", 5, RAW_STYLE_TEXT);
    }
    return false;
}
