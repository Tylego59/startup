import React, { useState, useEffect } from 'react';

export function Friends() {
  const [reviews, setReviews] = useState([]);
  const [savedIdeas, setSavedIdeas] = useState([]);
  const [ideaTitle, setIdeaTitle] = useState('');
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [selectedReviewId, setSelectedReviewId] = useState(null);
  const [error, setError] = useState('');
  const [wsConnected, setWsConnected] = useState(false);
  const [liveNotification, setLiveNotification] = useState('');

  useEffect(() => {
    fetch('/api/reviews')
      .then((res) => {
        if (!res.ok) {
          throw new Error('Please log in to view and post idea reviews.');
        }
        return res.json();
      })
      .then((data) => setReviews(data))
      .catch((err) => setError(err.message));

    fetch('/api/ideas')
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        setSavedIdeas(data);
        if (data.length > 0) {
          setIdeaTitle(data[0].title);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const protocol = window.location.protocol === 'http:' ? 'ws' : 'wss';
    const socket = new WebSocket(`${protocol}://${window.location.host}/ws`);
    let clearTimer = null;

    function showTemporaryNotification(text) {
      setLiveNotification(text);
      if (clearTimer) {
        clearTimeout(clearTimer);
      }
      clearTimer = setTimeout(() => {
        setLiveNotification('');
      }, 7000);
    }

    socket.onopen = () => {
      setWsConnected(true);
    };

    socket.onclose = () => {
      setWsConnected(false);
    };

    socket.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.reviews) {
          setReviews(msg.reviews);
        }
        if (msg.type === 'reviewAdded') {
          showTemporaryNotification(
            `🔴 Live: ${msg.author} just rated "${msg.ideaTitle}" ${msg.rating}/5 hearts!`
          );
        } else if (msg.type === 'reviewVoted') {
          showTemporaryNotification(
            `🔴 Live: ${msg.author} reacted to "${msg.ideaTitle}"`
          );
        }
      } catch (err) {
        console.error('WebSocket message error:', err);
      }
    };

    return () => {
      if (clearTimer) {
        clearTimeout(clearTimer);
      }
      socket.close();
    };
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!ideaTitle.trim() || !comment.trim()) {
      setError('Please select a date idea and enter a review comment.');
      return;
    }

    const chosenIdea = savedIdeas.find((i) => i.title === ideaTitle);

    const res = await fetch('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ideaTitle: ideaTitle.trim(),
        description: chosenIdea?.description || '',
        estimatedCost: chosenIdea?.estimatedCost || '',
        proTip: chosenIdea?.proTip || '',
        rating: Number(rating),
        comment: comment.trim(),
      }),
    });

    if (res.ok) {
      const updatedReviews = await res.json();
      setReviews(updatedReviews);
      setIdeaTitle(savedIdeas.length > 0 ? savedIdeas[0].title : '');
      setRating(5);
      setHoverRating(0);
      setComment('');
    } else {
      setError('Failed to post review. Make sure you are logged in.');
    }
  }

  function toggleReviewDetails(id) {
    setSelectedReviewId((prev) => (prev === id ? null : id));
  }

  function isIdeaSaved(title) {
    return savedIdeas.some(
      (idea) => idea.title.trim().toLowerCase() === title.trim().toLowerCase()
    );
  }

  async function handleSaveFromReview(e, rev) {
    e.stopPropagation(); // Prevent expanding/collapsing the card when clicking Save
    setError('');

    try {
      const res = await fetch('/api/ideas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: rev.ideaTitle,
          description: rev.description || '',
          estimatedCost: rev.estimatedCost || 'Varies',
          proTip: rev.proTip || '',
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.msg || 'Could not save date idea.');
      }

      const newlySaved = await res.json();
      setSavedIdeas((prev) => {
        const updated = [newlySaved, ...prev];
        if (!ideaTitle) {
          setIdeaTitle(newlySaved.title);
        }
        return updated;
      });
    } catch (err) {
      setError(err.message);
    }
  }

  const currentUser = localStorage.getItem('userName') || '';

  async function handleVote(e, reviewId, type) {
    e.stopPropagation();
    setError('');

    try {
      const res = await fetch(`/api/reviews/${reviewId}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type }),
      });

      if (!res.ok) {
        throw new Error('Make sure you are logged in to react to reviews.');
      }

      const updatedReviews = await res.json();
      setReviews(updatedReviews);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <main className="container-fluid bg-secondary text-center py-4">
      <div className="container">
        <h1>Friends & Date Reviews</h1>
        <p className="text-white">
          Shared date ideas from the community. Click any review card to see the full date details!
        </p>

        <div className="d-flex justify-content-center align-items-center gap-2 mb-3">
          <span
            className="badge"
            style={{
              backgroundColor: wsConnected ? 'rgba(16, 185, 129, 0.18)' : 'rgba(245, 158, 11, 0.18)',
              border: `1px solid ${wsConnected ? 'rgba(16, 185, 129, 0.45)' : 'rgba(245, 158, 11, 0.45)'}`,
              color: wsConnected ? '#a7f3d0' : '#fde68a',
              padding: '0.4rem 0.75rem',
            }}
          >
            {wsConnected ? '● Live Feed Connected' : '○ Connecting to Live Feed...'}
          </span>
        </div>

        {liveNotification && (
          <div className="alert alert-info py-2 px-3 my-2">
            {liveNotification}
          </div>
        )}

        {error && <div className="alert alert-warning">{error}</div>}

        <form onSubmit={handleSubmit} className="card p-4 my-4 text-start">
          <h4>Share a Date Review</h4>
          <div className="mb-3">
            <label htmlFor="review-title" className="form-label">
              Date Idea
            </label>
            <select
              id="review-title"
              className="form-select"
              value={ideaTitle}
              onChange={(e) => setIdeaTitle(e.target.value)}
              disabled={savedIdeas.length === 0}
            >
              {savedIdeas.length === 0 ? (
                <option value="">No saved ideas yet — generate one first!</option>
              ) : (
                savedIdeas.map((idea) => (
                  <option key={idea.id} value={idea.title}>
                    {idea.title}
                  </option>
                ))
              )}
            </select>
          </div>
          <div className="mb-3">
            <label className="form-label d-block">Rating</label>
            <div
              className="heart-rating-picker"
              role="radiogroup"
              aria-label="Rating out of 5 hearts"
              onMouseLeave={() => setHoverRating(0)}
            >
              {[1, 2, 3, 4, 5].map((heart) => {
                const isFilled = heart <= (hoverRating || rating);
                return (
                  <button
                    key={heart}
                    type="button"
                    className={`heart-btn ${isFilled ? 'filled' : ''}`}
                    onClick={() => setRating(heart)}
                    onMouseEnter={() => setHoverRating(heart)}
                    aria-label={`${heart} heart${heart > 1 ? 's' : ''}`}
                    aria-checked={rating === heart}
                    role="radio"
                  >
                    {isFilled ? '♥' : '♡'}
                  </button>
                );
              })}
              <span className="ms-2 small" style={{ color: '#b8b3cc' }}>
                {hoverRating || rating} / 5
              </span>
            </div>
          </div>
          <div className="mb-3">
            <label htmlFor="review-comment" className="form-label">
              Review
            </label>
            <textarea
              id="review-comment"
              className="form-control"
              rows="2"
              placeholder="How did it go?"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
          </div>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={savedIdeas.length === 0}
          >
            Post Review
          </button>
        </form>

        <div className="row g-3 text-start">
          {reviews.map((rev) => {
            const isSelected = selectedReviewId === rev.id;
            const likes = rev.likes || [];
            const dislikes = rev.dislikes || [];
            const hasLiked = likes.includes(currentUser);
            const hasDisliked = dislikes.includes(currentUser);
            const numericRating = Math.max(0, Math.min(5, Math.round(Number(rev.rating) || 0)));

            return (
              <div key={rev.id} className="col-md-6">
                <div
                  className={`card h-100 p-3 selectable-card ${isSelected ? 'selected' : ''}`}
                  onClick={() => toggleReviewDetails(rev.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      toggleReviewDetails(rev.id);
                    }
                  }}
                >
                  <div className="d-flex justify-content-between align-items-start gap-2">
                    <div>
                      <h5 className="mb-1">{rev.ideaTitle}</h5>
                      <div className="review-hearts mb-2" aria-label={`${numericRating} out of 5 hearts`}>
                        <span>{'♥'.repeat(numericRating)}</span>
                        <span className="empty-hearts">{'♡'.repeat(5 - numericRating)}</span>
                      </div>
                    </div>
                    <span className="small" style={{ color: 'var(--triad-amber)' }}>
                      {isSelected ? '▲ Hide details' : '▼ View details'}
                    </span>
                  </div>
                  <p className="mb-2">{rev.comment}</p>

                  {isSelected && (
                    <div className="mt-2 pt-2 border-top border-secondary">
                      {rev.estimatedCost && (
                        <p className="mb-1 small" style={{ color: '#c4b5fd' }}>
                          <strong>Estimated Cost:</strong> {rev.estimatedCost}
                        </p>
                      )}
                      <p className="mb-2 small">
                        {rev.description || 'No description saved for this date idea.'}
                      </p>
                      {rev.proTip && (
                        <div className="alert alert-info py-2 px-3 mb-2 small">
                          <strong>Tip:</strong> {rev.proTip}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-auto pt-2">
                    <div className="d-flex align-items-center gap-2">
                      <button
                        type="button"
                        className={`btn btn-sm btn-vote ${hasLiked ? 'active-like' : ''}`}
                        onClick={(e) => handleVote(e, rev.id, 'like')}
                        aria-label="Like review"
                      >
                        ❤️ <span>{likes.length}</span>
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm btn-vote ${hasDisliked ? 'active-dislike' : ''}`}
                        onClick={(e) => handleVote(e, rev.id, 'dislike')}
                        aria-label="Dislike review"
                      >
                        💔 <span>{dislikes.length}</span>
                      </button>
                      <small className="text-muted ms-1">By {rev.author}</small>
                    </div>

                    {isIdeaSaved(rev.ideaTitle) ? (
                      <span
                        className="badge"
                        style={{
                          backgroundColor: 'rgba(16, 185, 129, 0.18)',
                          border: '1px solid rgba(16, 185, 129, 0.45)',
                          color: '#a7f3d0',
                          padding: '0.4rem 0.65rem',
                        }}
                      >
                        Saved ✓
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-sm btn-save-idea"
                        onClick={(e) => handleSaveFromReview(e, rev)}
                      >
                        + Save Idea
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </main>
  );
}