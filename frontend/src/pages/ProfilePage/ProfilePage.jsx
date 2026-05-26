import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { profileApi } from '../../api/client';
import { syncProfileWithSheet } from '../../api/profileApi';
import './ProfilePage.css';

const FEEDBACK_STORAGE_KEY = (profileId) => `feedback_${profileId}`;

const initialsOf = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase() || '')
    .join('') || '?';

const Icon = ({ name, fill = false, className = '' }) => (
  <span
    className={`material-symbols-outlined ${className}`}
    style={fill ? { fontVariationSettings: "'FILL' 1" } : undefined}
  >
    {name}
  </span>
);

const StarRow = ({ rating = 5 }) => {
  let n = Math.round(Number(rating));
  if (isNaN(n) || n < 1) n = 5;
  if (n > 5) n = 5;
  return (
    <div className="pp-stars">
      {Array.from({ length: 5 }).map((_, i) => (
        <Icon key={i} name="star" fill={i < n} className={i < n ? 'pp-star-on' : 'pp-star-off'} />
      ))}
    </div>
  );
};

export default function ProfilePage() {
  const { id } = useParams();
  const [selectedProfileId] = useState(id || null);
  const [activeProfileData, setActiveProfileData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [feedbackState, setFeedbackState] = useState('idle');
  const [feedbackType, setFeedbackType]   = useState(null);
  const [feedbackComment, setFeedbackComment] = useState('');

  const fetchProfile = async (idToFetch) => {
    if (!idToFetch) return;
    setLoading(true);
    try {
      const response = await profileApi.getProfile(idToFetch);
      if (response.success && response.data) {
        setActiveProfileData(response.data);
        setError('');
      } else {
        setError(response.message || 'Profile not found');
      }
    } catch (err) {
      setError('Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  const applySync = (syncResponse) => {
    if (!syncResponse?.success || !syncResponse.data) return;
    const merged = { ...syncResponse.data.profile, reviews: syncResponse.data.reviews };
    setActiveProfileData(prev =>
      JSON.stringify(prev) === JSON.stringify(merged) ? prev : merged
    );
  };

  useEffect(() => {
    if (!selectedProfileId) return;
    fetchProfile(selectedProfileId).then(() => {
      syncProfileWithSheet(selectedProfileId).then(applySync);
    });
  }, [selectedProfileId]);

  useEffect(() => {
    if (!selectedProfileId) return;
    const intervalId = setInterval(async () => {
      const response = await syncProfileWithSheet(selectedProfileId);
      applySync(response);
    }, 5000);
    return () => clearInterval(intervalId);
  }, [selectedProfileId]);

  useEffect(() => {
    if (!selectedProfileId) return;
    const saved = localStorage.getItem(FEEDBACK_STORAGE_KEY(selectedProfileId));
    if (saved) {
      const { type } = JSON.parse(saved);
      setFeedbackType(type);
      setFeedbackState('submitted');
    } else {
      setFeedbackState('idle');
      setFeedbackType(null);
      setFeedbackComment('');
    }
  }, [selectedProfileId]);

  // Updated to ask for comments on BOTH positive and negative feedback
  const handleFeedbackClick = (type) => {
    setFeedbackType(type);
    setFeedbackState('commenting'); 
  };

  const submitFeedback = async (type, comment) => {
    setFeedbackState('submitting');
    try {
      await fetch('/api/save_feedback.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile_id: selectedProfileId, type, comment }),
      });
    } catch (_) {}
    localStorage.setItem(FEEDBACK_STORAGE_KEY(selectedProfileId), JSON.stringify({ type }));
    setFeedbackState('submitted');
  };

  if (loading) {
    return (
      <div className="pp-status">
        <div className="pp-spinner" />
        <p>Loading Profile…</p>
      </div>
    );
  }

  if (error || !activeProfileData) {
    return (
      <div className="pp-status">
        <h2>Oops!</h2>
        <p>{error || 'Profile not found.'}</p>
      </div>
    );
  }

  const p = activeProfileData;
  const photo = p.photoUrl || 'https://via.placeholder.com/280/cccccc/ffffff?text=Photo';
  const hasReviews = Array.isArray(p.reviews) && p.reviews.length > 0;
  const displayName = p.name || 'Ahmadhu Aaqil I.';

  return (
    <div className="pp-page">
      <header className="pp-hero">
        <div className="pp-hero-inner">
          <div className="pp-topbar pp-anim pp-delay-0">
            <div className="pp-brand">
             <img src="/assets/logos/vdart_logo.png" alt="vdart logo" height="60" width="100"/>
            </div>
            <div className="pp-verified-pill">
              <Icon name="verified" fill /> <span>Verified Recruiter</span>
            </div>
          </div>

          <div className="pp-hero-text pp-anim pp-delay-100">
            <h1>Meet Your Future Recruiter</h1>
            <p>Guiding you to your next career breakthrough.</p>
          </div>
        </div>
      </header>

      <main className="pp-main">
        <section className="pp-profile-card pp-anim pp-delay-200">
          <div className="pp-photo">
            <img src={photo} alt={displayName} />
          </div>

          <div className="pp-profile-info">
            <div className="pp-name-block">
              <h2>{displayName}</h2>
              <p className="pp-title">{p.title || 'Technical Recruiter'}</p>
              {p.phone && (
                <a href={`tel:${p.phone}`} className="pp-phone">
                  <Icon name="call" /> {p.phone}
                </a>
              )}
              {p.email && (
                <a href={`mailto:${p.email}`} className="pp-phone">
                  <Icon name="mail" /> {p.email}
                </a>
              )}
            </div>

            <div className="pp-bio">
              <Icon name="format_quote" fill className="pp-quote" />
              <p>
                My passion is connecting talented people with career-defining roles.
                Let's work together to find your perfect fit and build a successful future.
              </p>
            </div>

            <div className="pp-cta-row">
              {p.linkedin && (
                <a href={p.linkedin} target="_blank" rel="noreferrer" className="pp-primary-btn">
                  <Icon name="link" /> Connect on LinkedIn
                </a>
              )}
              <a href="https://www.vdart.com/careers" target="_blank" rel="noreferrer" className="pp-secondary-btn">
                Explore Careers <span aria-hidden>→</span>
              </a>
            </div>

            {/* INTEGRATED FEEDBACK UI */}
            <div className="pp-inline-feedback">
              {feedbackState === 'submitted' ? (
                <div className="pp-thanks-inline">
                  <div className="pp-thanks-emoji">{feedbackType === 'up' ? '🎉' : '🙏'}</div>
                  <div>
                    <h4>Thanks for your feedback!</h4>
                    <p>
                      {feedbackType === 'up'
                        ? "We're glad you had a great experience."
                        : "We appreciate you letting us know. We'll work to improve."}
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  <div className="pp-feedback-prompt">
                    <p className="pp-feedback-title">How was your experience with {displayName.split(' ')[0]}?</p>
                    <div className="pp-feedback-buttons">
                      <button
                        className={`pp-feedback-btn pp-feedback-up${feedbackType === 'up' ? ' is-selected' : ''}`}
                        onClick={() => handleFeedbackClick('up')}
                        disabled={feedbackState === 'submitting'}
                      >
                        <span className="pp-feedback-emoji">👍</span>
                        <span>Great</span>
                      </button>
                      <button
                        className={`pp-feedback-btn pp-feedback-down${feedbackType === 'down' ? ' is-selected' : ''}`}
                        onClick={() => handleFeedbackClick('down')}
                        disabled={feedbackState === 'submitting'}
                      >
                        <span className="pp-feedback-emoji">👎</span>
                        <span>Not great</span>
                      </button>
                    </div>
                  </div>

                  {feedbackState === 'commenting' && (
                    <div className="pp-comment-box pp-comment-box-inline">
                      <label htmlFor="pp-comment">
                        {feedbackType === 'up' 
                          ? 'Tell us what went well (optional):' 
                          : 'Tell us what went wrong (optional):'}
                      </label>
                      <textarea
                        id="pp-comment"
                        value={feedbackComment}
                        onChange={(e) => setFeedbackComment(e.target.value)}
                        placeholder="Describe your experience…"
                        rows={2}
                      />
                      <button
                        className="pp-comment-submit"
                        onClick={() => submitFeedback(feedbackType, feedbackComment)}
                      >
                        Submit Feedback
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
            {/* END INTEGRATED FEEDBACK UI */}

          </div>
        </section>

        <section className="pp-section pp-anim pp-delay-300">
          <div className="pp-section-header">
            <div>
              <h3>Why VDart?</h3>
              <p className="pp-section-sub">A workplace built around your growth.</p>
            </div>
          </div>

          <div className="pp-features-grid">
            <article className="pp-feature pp-feature-primary">
              <div className="pp-feature-icon"><Icon name="trending_up" /></div>
              <h4>Accelerated Growth</h4>
              <p>Fast-track your career with clear progression paths and one-on-one mentorship from senior leaders.</p>
            </article>
            <article className="pp-feature pp-feature-secondary">
              <div className="pp-feature-icon"><Icon name="groups" /></div>
              <h4>Collaborative Culture</h4>
              <p>Work alongside diverse, high-performing teams that support and inspire you every day.</p>
            </article>
            <article className="pp-feature pp-feature-tertiary">
              <div className="pp-feature-icon"><Icon name="lightbulb" /></div>
              <h4>Innovative Projects</h4>
              <p>Engage with cutting-edge technologies and modern solutions for industry-leading clients.</p>
            </article>
          </div>
        </section>

        {hasReviews && (
          <section className="pp-section pp-anim pp-delay-400">
            <div className="pp-section-header">
              <div>
                <h3>Candidate Stories</h3>
                <p className="pp-section-sub">Hear from candidates I've recently placed.</p>
              </div>
            </div>
            <div className="pp-stories-grid">
              {p.reviews.map((r, i) => (
                <article className="pp-story" key={i}>
                  <div className="pp-story-head">
                    <div className="pp-avatar">{initialsOf(r.author)}</div>
                    <div>
                      <p className="pp-story-author">{r.author}</p>
                      <StarRow rating={r.rating} />
                    </div>
                  </div>
                  <p className="pp-story-text">"{r.text}"</p>
                </article>
              ))}
            </div>
          </section>
        )}

        <footer className="pp-footer pp-anim pp-delay-500">
          <p>© {new Date().getFullYear()} VDart Digital. All rights reserved.</p>
        </footer>
      </main>
    </div>
  );
}