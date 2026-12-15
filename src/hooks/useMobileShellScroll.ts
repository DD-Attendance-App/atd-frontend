import { useEffect } from 'react'

const MQ = '(max-width: 767px)'
const CLASS = 'shell-scroll-mobile'

/** Fixed top/bottom chrome + scrollable main on phone-sized viewports. */
export function useMobileShellScroll() {
  useEffect(() => {
    const mq = window.matchMedia(MQ)
    const apply = () => {
      document.body.classList.toggle(CLASS, mq.matches)
    }
    apply()
    mq.addEventListener('change', apply)
    return () => {
      document.body.classList.remove(CLASS)
      mq.removeEventListener('change', apply)
    }
  }, [])
}