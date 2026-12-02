# -*- coding: utf-8 -*-
"""极简 Markdown -> 自包含 HTML（够用即可：标题/段落/引用/表格/列表/代码块/粗体/行内码/链接/分隔线）"""
import re, sys, html, io

def esc(s):
    return s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')

def inline(s):
    # 先用占位符保护行内代码
    codes = []
    def stow(m):
        codes.append(m.group(1))
        return '\x00C%d\x00' % (len(codes) - 1)
    s = re.sub(r'`([^`]+)`', stow, s)
    s = esc(s)
    s = re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', s)
    s = re.sub(r'\[([^\]]+)\]\((https?://[^)\s]+)\)', r'<a href="\2" target="_blank" rel="noopener">\1</a>', s)
    # 自动链接：<https://...>（转义后为 &lt;https://...&gt;）
    s = re.sub(r'&lt;(https?://[^&\s<>]+?)&gt;', r'<a href="\1" target="_blank" rel="noopener">\1</a>', s)
    def back(m):
        return '<code>' + esc(codes[int(m.group(1))]) + '</code>'
    s = re.sub(r'\x00C(\d+)\x00', back, s)
    return s

def is_block_start(line):
    t = line.strip()
    return (t.startswith('#') or t.startswith('>') or t.startswith('|')
            or t.startswith('```') or t == '---'
            or re.match(r'^\s*[-*]\s+', line) or re.match(r'^\s*\d+\.\s+', line))

def render(md):
    lines = md.split('\n')
    out, i, n = [], 0, len(lines)
    while i < n:
        line = lines[i]
        s = line.strip()

        if not s:
            i += 1
            continue

        # 代码块
        if s.startswith('```'):
            lang = s[3:].strip()
            i += 1
            buf = []
            while i < n and not lines[i].strip().startswith('```'):
                buf.append(lines[i]); i += 1
            i += 1
            cls = ' class="lang-%s"' % lang if lang else ''
            out.append('<pre><code%s>%s</code></pre>' % (cls, esc('\n'.join(buf))))
            continue

        # 分隔线
        if s == '---':
            out.append('<hr>')
            i += 1
            continue

        # 标题
        m = re.match(r'^(#{1,6})\s+(.*)$', s)
        if m:
            lv = len(m.group(1))
            out.append('<h%d>%s</h%d>' % (lv, inline(m.group(2).strip()), lv))
            i += 1
            continue

        # 引用
        if s.startswith('>'):
            buf = []
            while i < n and lines[i].strip().startswith('>'):
                buf.append(re.sub(r'^\s*>\s?', '', lines[i]))
                i += 1
            body = '<br>'.join(inline(x) for x in buf if x.strip())
            out.append('<blockquote>%s</blockquote>' % body)
            continue

        # 表格
        if s.startswith('|'):
            rows = []
            while i < n and lines[i].strip().startswith('|'):
                rows.append(lines[i].strip()); i += 1
            def cells(r):
                r = r.strip()
                if r.startswith('|'): r = r[1:]
                if r.endswith('|'): r = r[:-1]
                return [c.strip() for c in r.split('|')]
            html_rows = []
            header_done = False
            for idx, r in enumerate(rows):
                cs = cells(r)
                if idx == 1 and all(re.match(r'^:?-{2,}:?$', c) for c in cs if c != ''):
                    continue  # 分隔行
                if not header_done and idx == 0:
                    html_rows.append('<tr>' + ''.join('<th>%s</th>' % inline(c) for c in cs) + '</tr>')
                    header_done = True
                    continue
                html_rows.append('<tr>' + ''.join('<td>%s</td>' % inline(c) for c in cs) + '</tr>')
            out.append('<table>%s</table>' % ''.join(html_rows))
            continue

        # 列表
        m = re.match(r'^(\s*)([-*]|\d+\.)\s+(.*)$', line)
        if m:
            items = []
            while i < n:
                mm = re.match(r'^(\s*)([-*]|\d+\.)\s+(.*)$', lines[i])
                if mm:
                    items.append([len(mm.group(1)), mm.group(2), mm.group(3)])
                    i += 1
                elif lines[i].strip() and lines[i].startswith('   ') and items:
                    items[-1][2] += ' ' + lines[i].strip()
                    i += 1
                elif not lines[i].strip():
                    # 空行后如果还是列表项则继续
                    j = i + 1
                    while j < n and not lines[j].strip():
                        j += 1
                    if j < n and re.match(r'^(\s*)([-*]|\d+\.)\s+', lines[j]):
                        i = j; continue
                    break
                else:
                    break
            out.append(build_list(items))
            continue

        # 段落
        buf = []
        while i < n and lines[i].strip() and not is_block_start(lines[i]):
            buf.append(lines[i].strip()); i += 1
        out.append('<p>%s</p>' % inline(' '.join(buf)))
    return '\n'.join(out)

def build_list(items):
    """按缩进生成嵌套列表"""
    html_out = []
    stack = []  # [(indent, tag)]
    for indent, marker, text in items:
        tag = 'ol' if re.match(r'\d+\.', marker) else 'ul'
        if not stack:
            html_out.append('<%s>' % tag); stack.append((indent, tag))
        else:
            top_indent, top_tag = stack[-1]
            if indent > top_indent:
                html_out.append('<%s>' % tag); stack.append((indent, tag))
            elif indent < top_indent:
                while stack and stack[-1][0] > indent:
                    html_out.append('</li></%s>' % stack[-1][1]); stack.pop()
                if stack and tag != stack[-1][1]:
                    html_out.append('</li></%s>' % stack[-1][1]); stack.pop()
                    html_out.append('<%s>' % tag); stack.append((indent, tag))
                else:
                    html_out.append('</li>')
            else:
                if tag != top_tag:
                    html_out.append('</li></%s>' % top_tag); stack.pop()
                    html_out.append('<%s>' % tag); stack.append((indent, tag))
                else:
                    html_out.append('</li>')
        html_out.append('<li>' + inline(text))
    while stack:
        html_out.append('</li></%s>' % stack[-1][1]); stack.pop()
    # 清理空 <li></li>
    return ''.join(html_out).replace('<li></li>', '<li>')

TEMPLATE = """<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<style>
  :root {{ color-scheme: light; }}
  * {{ box-sizing: border-box; }}
  body {{
    font-family: "Microsoft YaHei UI", "Microsoft YaHei", "PingFang SC",
                 "Hiragino Sans GB", system-ui, -apple-system, sans-serif;
    font-size: 16px; line-height: 1.78; color: #1f2933; background: #fbfbf9;
    max-width: 900px; margin: 0 auto; padding: 40px 28px 100px;
  }}
  h1 {{ font-size: 28px; line-height: 1.4; border-bottom: 3px solid #2f6feb; padding-bottom: 12px; margin: 8px 0 24px; }}
  h2 {{ font-size: 22px; margin: 44px 0 16px; padding-left: 12px; border-left: 5px solid #2f6feb; }}
  h3 {{ font-size: 18px; margin: 30px 0 10px; color: #14315c; background: #eef3fb; padding: 6px 12px; border-radius: 5px; }}
  h4 {{ font-size: 16px; margin: 22px 0 8px; color: #14315c; }}
  p {{ margin: 12px 0; }}
  strong {{ color: #0b1b30; }}
  a {{ color: #1a5fd0; text-decoration: none; border-bottom: 1px solid #b9cdf0; word-break: break-all; }}
  a:hover {{ border-bottom-color: #1a5fd0; }}
  code {{
    font-family: Consolas, "Cascadia Mono", "Courier New", monospace;
    background: #eef1f5; color: #9c2b1f; padding: 1px 5px; border-radius: 3px; font-size: 0.9em;
  }}
  pre {{ background: #1e2430; color: #e6edf3; padding: 16px 18px; border-radius: 8px; overflow-x: auto; margin: 16px 0; }}
  pre code {{ background: none; color: inherit; padding: 0; font-size: 13px; line-height: 1.6; }}
  blockquote {{
    margin: 18px 0; padding: 12px 18px; background: #f2f5f9;
    border-left: 4px solid #8aa9d6; color: #46536b; border-radius: 0 6px 6px 0;
  }}
  table {{ border-collapse: collapse; width: 100%; margin: 18px 0; font-size: 14px; display: block; overflow-x: auto; }}
  th, td {{ border: 1px solid #d3dae4; padding: 8px 11px; text-align: left; vertical-align: top; }}
  th {{ background: #e9eff8; font-weight: 600; white-space: nowrap; }}
  tr:nth-child(even) td {{ background: #f8fafd; }}
  hr {{ border: none; border-top: 1px solid #e0e5ec; margin: 34px 0; }}
  ul, ol {{ margin: 10px 0; padding-left: 26px; }}
  li {{ margin: 6px 0; }}
  li > ul, li > ol {{ margin: 6px 0 6px; }}
  @media print {{ body {{ max-width: none; }} pre {{ white-space: pre-wrap; }} }}
</style>
</head>
<body>
{body}
</body>
</html>
"""

def main(src, dst):
    md = io.open(src, encoding='utf-8').read()
    body = render(md)
    title = re.search(r'^#\s+(.+)$', md, re.M)
    title = title.group(1).strip() if title else '文档'
    io.open(dst, 'w', encoding='utf-8', newline='\n').write(
        TEMPLATE.format(title=esc(title), body=body))
    print('OK ->', dst)

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
