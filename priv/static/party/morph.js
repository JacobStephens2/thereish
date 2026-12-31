// Redraws a screen without restarting the animations of what did not change.
import {text} from './kit.js'

export function morph(el, view) {
  const next = document.createElement(el.tagName)
  next.innerHTML = text(view)
  kids(el, next)
}
function kids(a, b) {
  const from = [...a.childNodes], to = [...b.childNodes]
  to.forEach((n, i) => {
    const o = from[i]
    if (!o) return a.appendChild(n)
    if (o.nodeType !== n.nodeType || o.nodeName !== n.nodeName || (o.dataset?.key ?? '') !== (n.dataset?.key ?? '')) return a.replaceChild(n, o)
    if (n.nodeType !== 1) { if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue; return }
    if (o.hasAttribute('data-keep') && n.hasAttribute('data-keep')) return
    for (const x of [...o.attributes]) if (!n.hasAttribute(x.name)) o.removeAttribute(x.name)
    for (const x of [...n.attributes]) if (o.getAttribute(x.name) !== x.value) o.setAttribute(x.name, x.value)
    kids(o, n)
  })
  from.slice(to.length).forEach(n => n.remove())
}
