/**
 * GuidelinesModal — Terms/Guidelines acceptance modal
 * rendered as a spatial 3D glass surface with mouse-tracked tilt,
 * Z-axis parallax cards, and tactile mechanical buttons.
 */
import { useRef } from 'react';
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useSpring,
  useTransform,
} from 'framer-motion';
import { X, CheckCircle, ShieldCheck, AlertTriangle, Headphones } from 'lucide-react';
import './GuidelinesModal.css';

const backdrop = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
  exit: { opacity: 0 },
};

const panel = {
  hidden: { opacity: 0, scale: 0.92, y: 30 },
  visible: {
    opacity: 1, scale: 1, y: 0,
    transition: { type: 'spring', stiffness: 280, damping: 24, delay: 0.05 },
  },
  exit: { opacity: 0, scale: 0.95, y: -20, transition: { duration: 0.2 } },
};

const sectionVariant = {
  hidden: { opacity: 0, x: -12 },
  visible: (i) => ({
    opacity: 1, x: 0,
    transition: { delay: 0.1 + i * 0.08, duration: 0.35 },
  }),
};

const SPRING = { stiffness: 150, damping: 25, mass: 0.5 };

export default function GuidelinesModal({ isOpen, onClose, onAccept, type = 'email' }) {
  const isLinkedIn = type === 'linkedin';
  const title = isLinkedIn ? 'LinkedIn Picture Guidelines' : 'Email Signature Guidelines';

  const panelRef = useRef(null);

  // Normalized cursor offset from panel center (-0.5 → 0.5)
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);

  // Sheen position in % for CSS radial-gradient
  const sheenX = useSpring(useTransform(pointerX, [-0.5, 0.5], [0, 100]), SPRING);
  const sheenY = useSpring(useTransform(pointerY, [-0.5, 0.5], [0, 100]), SPRING);
  const sheenXPct = useTransform(sheenX, (v) => `${v}%`);
  const sheenYPct = useTransform(sheenY, (v) => `${v}%`);

  const handleMouseMove = (e) => {
    const el = panelRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    pointerX.set(x);
    pointerY.set(y);
  };

  const handleMouseLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  const sections = isLinkedIn
    ? [
        { icon: <CheckCircle size={20} />, title: 'Photo Requirements', text: 'Ensure your photo meets professional LinkedIn standards. The photo should be a clear headshot with a neutral background and professional attire.' },
        { icon: <CheckCircle size={20} />, title: 'Image Quality', text: 'Upload a high-quality image (minimum 400×400 pixels). The photo should be well-lit and in focus. Avoid using filters or heavy editing.' },
        { icon: <ShieldCheck size={20} />, title: 'Professional Standards', text: "Your photo should reflect VDart Group's professional image. Maintain appropriate business attire and a professional appearance." },
        { icon: <AlertTriangle size={20} />, title: 'Usage Guidelines', text: 'The generated image is for professional use on LinkedIn and other business platforms associated with VDart Group companies.' },
        { icon: <Headphones size={20} />, title: 'Support', text: 'For assistance with your LinkedIn profile picture, please contact csm@vdartinc.com.' },
      ]
    : [
        { icon: <CheckCircle size={20} />, title: 'Signature Selection', text: "Ensure to select your own entities for the signature. Do not use VDart's signature if working for Dimiour, TrustPeople." },
        { icon: <ShieldCheck size={20} />, title: 'Signature Integrity', text: 'Do not modify the signature in any way. This includes not adding any fields or altering the format and fonts of the signature.' },
        { icon: <AlertTriangle size={20} />, title: 'Compliance and Escalation', text: "Any modifications found in the signature will lead to escalation according to the company's policy." },
        { icon: <Headphones size={20} />, title: 'Assistance', text: 'If you need assistance or have questions about setting up your signature, please reach out to csm@vdartinc.com.' },
      ];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="modal-overlay guidelines-modal-3d"
          variants={backdrop}
          initial="hidden"
          animate="visible"
          exit="exit"
          onClick={onClose}
        >
          <motion.div
            ref={panelRef}
            className="modal-panel gm3d-panel"
            variants={panel}
            onClick={(e) => e.stopPropagation()}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            style={{
              maxWidth: 720,
              '--mouse-x': sheenXPct,
              '--mouse-y': sheenYPct,
            }}
          >
            <span className="gm3d-sheen" aria-hidden="true" />

            <div className="modal-header gm3d-header">
              <h2>{title}</h2>
              <button
                className="modal-close gm3d-close"
                onClick={onClose}
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            <div className="modal-body gm3d-body">
              <p className="gm3d-lede">
                {isLinkedIn
                  ? 'Please review these important guidelines before proceeding.'
                  : 'Welcome to our service. By proceeding, you agree to these guidelines.'}
              </p>

              {sections.map((section, i) => (
                <motion.div
                  key={section.title}
                  className="guideline-section gm3d-card"
                  custom={i}
                  variants={sectionVariant}
                  initial="hidden"
                  animate="visible"
                  whileHover={{
                    z: 25,
                    boxShadow:
                      '0 24px 40px -16px rgba(0, 0, 0, 0.55), 0 6px 12px -6px rgba(0, 0, 0, 0.4)',
                  }}
                  transition={{ type: 'spring', stiffness: 220, damping: 20 }}
                >
                  <motion.span
                    className="gm3d-card-icon"
                    whileHover={{ z: 40 }}
                    transition={{ type: 'spring', stiffness: 220, damping: 18 }}
                  >
                    {section.icon}
                  </motion.span>
                  <div className="gm3d-card-text">
                    <h4>{section.title}</h4>
                    <p>{section.text}</p>
                  </div>
                </motion.div>
              ))}
            </div>

            <div className="modal-footer gm3d-footer">
              <motion.button
                className="gm3d-accept"
                onClick={onAccept}
                whileHover={{ y: -1 }}
                whileTap={{ y: 4 }}
                transition={{ type: 'spring', stiffness: 400, damping: 22 }}
                id="accept-guidelines"
              >
                <span className="gm3d-accept-face">
                  <CheckCircle size={18} />
                  {isLinkedIn ? 'I Understand and Proceed' : 'I Understand and Accept'}
                </span>
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
