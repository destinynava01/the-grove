import { motion } from 'motion/react'

// Springs its content into view the first time it scrolls onto the screen
export function Reveal({ children, delay = 0, className, y = 26 }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-30px' }}
      transition={{ type: 'spring', stiffness: 110, damping: 17, delay }}>
      {children}
    </motion.div>
  )
}
