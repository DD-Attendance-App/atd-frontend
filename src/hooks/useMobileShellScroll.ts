import { useEffect } from 'react'

const MQ = '(max-width: 767px)'
const CLASS = 'shell-scroll-mobile'

/** Fixed top/bottom chrome + scrollable main on phone-sized viewports. */
export function useMobileShellScroll() {
  useEffect(() => {
    const mq = window.matchMedia(MQ)
    const apply = () => {
      const native = document.documentElement.getAttribute('data-native') === 'true'
      document.body.classList.toggle(CLASS, native || mq.matches)
    }
    apply()
    mq.addEventListener('change', apply)
    const observer = new MutationObserver(apply)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-native'] })
    return () => {
      document.body.classList.remove(CLASS)
      mq.removeEventListener('change', apply)
      observer.disconnect()
    }
  }, [])
}