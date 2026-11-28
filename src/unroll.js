// Unrolls downward from the top, like a scroll or a drawer
export const unroll = {
  initial: { opacity: 0, scaleY: 0.4, y: -16 },
  animate: { opacity: 1, scaleY: 1, y: 0 },
  exit: { opacity: 0, scaleY: 0.5, y: -10 },
  transition: { type: 'spring', stiffness: 160, damping: 20 },
  style: { transformOrigin: '50% 0%' },
}
