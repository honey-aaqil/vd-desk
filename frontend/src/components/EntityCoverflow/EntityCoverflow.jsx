/**
 * EntityCoverflow — Award-winning 3D card carousel for entity selection.
 * Features: cinematic 3D depth, aurora gradient layers, breathing animations,
 * spotlight effects, sparkle overlays, keyboard navigation, and side controls.
 */
import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import './EntityCoverflow.css';

// Inline LinkedIn brand icon (lucide-react doesn't include brand logos)
const LinkedinIcon = ({ size = 18 }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
  >
    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.063 2.063 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
  </svg>
);

export default function EntityCoverflow({
  entities = [],
  onSelectGenerator = () => {},
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [showActions, setShowActions] = useState(false);
  const [direction, setDirection] = useState(0);

  // Calculate 3D positioning based on signed distance from active card
  const getCardPosition = (entityIndex) => {
    const len = entities.length;
    let distance = entityIndex - activeIndex;
    // Wrap to shortest signed distance
    if (distance > len / 2) distance -= len;
    if (distance < -len / 2) distance += len;

    if (distance === 0) {
      return {
        x: 0,
        scale: 1,
        rotateY: 0,
        zIndex: 30,
        opacity: 1,
        translateZ: 60,
      };
    } else if (distance === 1) {
      return {
        x: 280,
        scale: 0.82,
        rotateY: -28,
        zIndex: 10,
        opacity: 1,
        translateZ: 0,
      };
    } else if (distance === -1) {
      return {
        x: -280,
        scale: 0.82,
        rotateY: 28,
        zIndex: 10,
        opacity: 1,
        translateZ: 0,
      };
    } else {
      return {
        x: distance > 0 ? 420 : -420,
        scale: 0.6,
        rotateY: distance > 0 ? -38 : 38,
        zIndex: 5,
        opacity: 0,
        translateZ: -100,
      };
    }
  };

  const rotateNext = useCallback(() => {
    setDirection(1);
    setActiveIndex((i) => (i + 1) % entities.length);
    setShowActions(false);
  }, [entities.length]);

  const rotatePrev = useCallback(() => {
    setDirection(-1);
    setActiveIndex((i) => (i - 1 + entities.length) % entities.length);
    setShowActions(false);
  }, [entities.length]);

  const handleCardClick = (index) => {
    if (index === activeIndex) {
      setShowActions((s) => !s);
    } else {
      setDirection(index > activeIndex ? 1 : -1);
      setActiveIndex(index);
      setShowActions(false);
    }
  };

  const handleAction = (type) => {
    onSelectGenerator(type, entities[activeIndex]);
  };

  // Keyboard navigation
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowRight') rotateNext();
      else if (e.key === 'ArrowLeft') rotatePrev();
      else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setShowActions((s) => !s);
      } else if (e.key === 'Escape') setShowActions(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [rotateNext, rotatePrev]);

  const activeEntity = entities[activeIndex];

  return (
    <div className="entity-coverflow-wrapper">
      {/* Side navigation arrows */}
      <button
        className="nav-arrow nav-arrow-left"
        onClick={rotatePrev}
        aria-label="Previous entity"
      >
        <ChevronLeft size={22} strokeWidth={2.5} />
      </button>
      <button
        className="nav-arrow nav-arrow-right"
        onClick={rotateNext}
        aria-label="Next entity"
      >
        <ChevronRight size={22} strokeWidth={2.5} />
      </button>

      {/* 3D Scene */}
      <div className="coverflow-scene">
        <div className="coverflow-container">
          {entities.map((entity, idx) => {
            const position = getCardPosition(idx);
            const isActive = idx === activeIndex;

            return (
              <motion.div
                key={entity.id}
                className={`coverflow-card-wrapper ${isActive ? 'is-active' : ''}`}
                animate={{
                  x: position.x,
                  scale: position.scale,
                  rotateY: position.rotateY,
                  z: position.translateZ,
                  zIndex: position.zIndex,
                  opacity: position.opacity,
                }}
                transition={{
                  type: 'spring',
                  stiffness: 120,
                  damping: 20,
                  mass: 0.9,
                }}
                onClick={() => handleCardClick(idx)}
                role="button"
                tabIndex={0}
                aria-label={`${entity.title} — ${isActive ? 'active card' : 'click to focus'}`}
              >
                <div className="card">
                  {/* Top accent bar */}
                  <div className="card-accent-bar" />

                  {/* Card Content */}
                  <div className="card-content">
                    {/* Logo */}
                    <div className={`card-logo ${entity.title.toLowerCase() === 'vdart' ? 'is-vdart' : ''}`}>
                      {entity.logoUrl ? (
                        <img
                          src={entity.logoUrl}
                          alt={entity.title}
                          className="logo-image"
                          draggable={false}
                        />
                      ) : (
                        <div className="logo-placeholder">
                          {entity.title.charAt(0)}
                        </div>
                      )}
                    </div>

                    {/* Title */}
                    <h3 className="card-title">{entity.title}</h3>

                    {/* Eyebrow */}
                    <div className="card-eyebrow">
                      <span>Recruiter Entity</span>
                    </div>

                    {/* Description */}
                    <p className="card-description">{entity.description}</p>

                    {/* Action Buttons / CTA */}
                    <AnimatePresence mode="wait">
                      {isActive && showActions ? (
                        <motion.div
                          key="actions"
                          className="card-actions"
                          initial={{ opacity: 0, y: 16 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 12 }}
                          transition={{
                            type: 'spring',
                            stiffness: 220,
                            damping: 24,
                          }}
                        >
                          <button
                            className="action-button action-primary"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleAction('linkedin');
                            }}
                          >
                            <span className="action-icon-wrap">
                              <LinkedinIcon size={16} />
                            </span>
                            <span className="action-label">LinkedIn Profile</span>
                            <ArrowRight size={14} className="action-arrow" />
                          </button>
                          <button
                            className="action-button action-secondary"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleAction('email');
                            }}
                          >
                            <span className="action-icon-wrap">
                              <Mail size={16} />
                            </span>
                            <span className="action-label">Email Signature</span>
                            <ArrowRight size={14} className="action-arrow" />
                          </button>
                        </motion.div>
                      ) : isActive ? (
                        <motion.div
                          key="cta"
                          className="card-cta-hint"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.25 }}
                        >
                          <span>Tap to reveal options</span>
                        </motion.div>
                      ) : null}
                    </AnimatePresence>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Bottom controls — dot indicators + active label */}
      
    </div>
  );
}
