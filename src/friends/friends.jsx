import React, {useState, useEffect} from 'react';

export function Friends() {
  const [reviews, setReviews] = useState([]);
  const [ideaTitle, setIdeaTitle] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/reviews')
      .then((res) => {
        if(!res.ok) {
          throw new Error("Please log in to view and post idea reviews.");
        }
        return res.json();
      })
      .then((data) => setReviews(data))
      .catch((err) => setError(err.message));
  }, []);

  async function handleSubmit(e){
    e.preventDefault();
    setError('');

    if (!ideaTitle.trim() || !comment.trim()){
      setError("Please enter both the date idea and review comment.");
      return;
    }

    const res = await fetch('/api/reviews', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        ideaTitle: ideaTitle.trim(),
        rating: Number(rating),
        comment: comment.trim(),
      }),
    });

    if(res.ok){
      const updatedReviews = await res.json();
      setReviews(updatedReviews);
      setIdeaTitle('');
      setRating(5);
      setComment('');
    } else {
      setError("Failed to post review. Make sure you are logged in.")
    }
  }

  return (
    <main className="container-fluid bg-secondary text-center py-4">
      <div className="container">
        <h1>Friends & Date Reviews</h1>
        <p className="text-white">Shared date ideas from the community.</p>

        {error && <div className="alert alert-warning">{error}</div>}

        <form onSubmit={handleSubmit} className="card p-4 my-4 text-start">
          <h4>Share a Date Review</h4>
          <div className="mb-3">
            <label htmlFor="review-title" className="form-label">Date Idea</label>
            <input
              id="review-title"
              type="text"
              className="form-controll"
              placeHolder="e.g., Mountain Hike & Painting"
              value={ideaTitle}
              onChange={(e) => setIdeaTitle(e.target.value)}
            />
          </div>
        </form>
      </div>
    </main>
  );
}