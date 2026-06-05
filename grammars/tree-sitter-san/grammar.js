/**
 * tree-sitter-san — grammar for San.js single-file components.
 *
 * Top level: a stream of <template> / <script> / <style> blocks plus comments.
 * - Template content is parsed as HTML-flavored tree with San extensions:
 *     * directive attributes: s-if / s-else / s-elif / s-for / s-bind / s-on / ...
 *     * shorthand bind: :foo="..."
 *     * shorthand on:    @foo="..."
 *     * interpolation:    {{ expr }}   (with optional | filter chain)
 *     * two-way binding:  {= expr =}
 * - <script> and <style> bodies are returned as raw text via an external
 *   C scanner; the languages/san/injections.scm file injects JS/CSS so they
 *   light up correctly without this grammar having to parse them.
 *
 * MVP scope: enough structure for highlighting + bracket/comment toggling.
 * Not yet covered: TS-typed scripts (lang="ts"), scoped style language
 * variants, custom delimiters. Add when needed.
 */
module.exports = grammar({
  name: 'san',

  // The external scanner produces these. Order MUST match scanner.c enum.
  externals: $ => [
    $.raw_script_text,
    $.raw_style_text,
  ],

  extras: $ => [
    /\s+/,
    $.comment,
  ],

  // Conflicts: none expected in MVP; declare as needed if `tree-sitter generate`
  // complains. Keeping list empty to surface ambiguities loudly.
  conflicts: $ => [],

  word: $ => $._word,

  rules: {
    // ───────── document ─────────
    document: $ => repeat($._top_level),

    _top_level: $ => choice(
      $.template_block,
      $.script_block,
      $.style_block,
      // stray text between blocks — tolerated but uninteresting
      $._loose_text,
    ),

    _loose_text: $ => /[^<\s][^<]*/,

    // ───────── comments (HTML style) ─────────
    // Allowed at SFC level and inside <template>.
    comment: $ => seq(
      '<!--',
      // body: anything that isn't the end marker. Using a token so the
      // scanner treats the whole comment atomically.
      optional($._comment_text),
      '-->',
    ),
    _comment_text: $ => token(prec(-1, /([^-]|-[^-]|--[^>])+/)),

    // ───────── <template> ─────────
    template_block: $ => seq(
      $.template_start_tag,
      repeat($._template_node),
      $.template_end_tag,
    ),
    template_start_tag: $ => seq(
      '<', alias($._kw_template, $.tag_name),
      repeat($.attribute),
      '>',
    ),
    template_end_tag: $ => seq(
      '</', alias($._kw_template, $.tag_name), '>',
    ),
    _kw_template: $ => 'template',

    // ───────── <script> ─────────
    script_block: $ => seq(
      $.script_start_tag,
      optional($.raw_script_text),
      $.script_end_tag,
    ),
    script_start_tag: $ => seq(
      '<', alias($._kw_script, $.tag_name),
      repeat($.attribute),
      '>',
    ),
    script_end_tag: $ => seq(
      '</', alias($._kw_script, $.tag_name), '>',
    ),
    _kw_script: $ => 'script',

    // ───────── <style> ─────────
    style_block: $ => seq(
      $.style_start_tag,
      optional($.raw_style_text),
      $.style_end_tag,
    ),
    style_start_tag: $ => seq(
      '<', alias($._kw_style, $.tag_name),
      repeat($.attribute),
      '>',
    ),
    style_end_tag: $ => seq(
      '</', alias($._kw_style, $.tag_name), '>',
    ),
    _kw_style: $ => 'style',

    // ───────── template contents ─────────
    _template_node: $ => choice(
      $.element,
      $.self_closing_element,
      $.interpolation,
      $.two_way_binding,
      $.text,
    ),

    element: $ => seq(
      $.start_tag,
      repeat($._template_node),
      $.end_tag,
    ),
    self_closing_element: $ => seq(
      '<',
      $.tag_name,
      repeat($.attribute),
      '/>',
    ),
    start_tag: $ => seq(
      '<',
      $.tag_name,
      repeat($.attribute),
      '>',
    ),
    end_tag: $ => seq('</', $.tag_name, '>'),

    // San's custom components are kebab-case; native HTML tags too.
    // Allowing colon for namespaced tags (rare but cheap to permit).
    tag_name: $ => /[a-zA-Z_][a-zA-Z0-9._:-]*/,

    // ───────── attributes ─────────
    attribute: $ => choice(
      $.directive_attribute,
      $.shorthand_bind_attribute,
      $.shorthand_on_attribute,
      $.normal_attribute,
    ),

    // s-if / s-else / s-for / s-bind:title / s-on:click.stop / ...
    directive_attribute: $ => seq(
      $.directive_name,
      optional(seq('=', $._attribute_value)),
    ),
    // Captures the whole directive token; highlights.scm peels out the
    // `s-foo` head vs the `:arg.modifier` tail via regex match captures.
    directive_name: $ => /s-[a-zA-Z][a-zA-Z0-9-]*(:[a-zA-Z_][a-zA-Z0-9_-]*)?(\.[a-zA-Z_][a-zA-Z0-9_-]*)*/,

    // :title="..."   (sugar for s-bind:title)
    shorthand_bind_attribute: $ => seq(
      alias(':', $.directive_marker),
      $.attribute_name,
      '=',
      $._attribute_value,
    ),

    // @click="..."   (sugar for s-on:click)
    shorthand_on_attribute: $ => seq(
      alias('@', $.directive_marker),
      $.attribute_name,
      optional(/\.[a-zA-Z_][a-zA-Z0-9_-]*(\.[a-zA-Z_][a-zA-Z0-9_-]*)*/),
      '=',
      $._attribute_value,
    ),

    normal_attribute: $ => seq(
      $.attribute_name,
      optional(seq('=', $._attribute_value)),
    ),
    attribute_name: $ => /[a-zA-Z_][a-zA-Z0-9_:.-]*/,

    _attribute_value: $ => choice(
      $.quoted_attribute_value,
      $.unquoted_attribute_value,
    ),
    quoted_attribute_value: $ => choice(
      seq('"', optional(alias(/[^"]+/, $.attribute_value)), '"'),
      seq("'", optional(alias(/[^']+/, $.attribute_value)), "'"),
    ),
    unquoted_attribute_value: $ => /[^\s"'=<>`]+/,

    // ───────── interpolation & two-way binding ─────────
    // {{ expr }}  — expression captured opaquely; injection.scm can route to JS.
    interpolation: $ => seq(
      '{{',
      alias($._expr_text_double_brace, $.expression),
      '}}',
    ),
    _expr_text_double_brace: $ => token(prec(-1, /([^}]|\}[^}])+/)),

    // {= expr =}
    two_way_binding: $ => seq(
      '{=',
      alias($._expr_text_two_way, $.expression),
      '=}',
    ),
    _expr_text_two_way: $ => token(prec(-1, /([^=]|=[^}])+/)),

    // Any text between tags / interpolations.
    // Must include at least one non-whitespace char so pure whitespace
    // (indentation between elements) is consumed by `extras` instead of
    // showing up as cosmetic (text) nodes in the AST.
    text: $ => /[^<{\s][^<{]*/,

    // Identifier-ish word for the `word` field above. Required by tree-sitter
    // for keyword extraction; we don't actually leverage it heavily.
    _word: $ => /[a-zA-Z_][a-zA-Z0-9_-]*/,
  },
});
