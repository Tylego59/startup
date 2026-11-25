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
            <label htmlFor="review-title" className="form-label">Date Idea:</label>
            <input
              id="review-title"
              type="text"
              className="form-controll"
              placeHolder="e.g., Mountain Hike & Painting"
              value={ideaTitle}
              onChange={(e) => setIdeaTitle(e.target.value)}
            />
          </div>
          <div className="mb-3">
            <label htmlFor="review-rating" className="form-label">Rating (1-5)</label>
            <select
              id="review-rating"
              className="form-select"
              value={rating}
              onChange={(e) => setRating(e.target.value)}
            >
              <option value={5}>5 - Amazing</option>
              <option value={4}>4 - Great</option>
              <option value={3}>3 - Good</option>
              <option value={2}>2 - Meh</option>
              <option value={1}>1 - Rough</option>
            </select>
          </div>
          <div className="mb-3">
            <label htmlFor="review-comment" className="form-label">Review</label>
            <textarea
              id="review-comment"
              className="form-control"
              rows="2"
              placeholder="How did it go?"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary">Post Review</button>
        </form>

        <div className="row g-3 text-start">
          {reviews.map((rev) => (
            <div key={rev.id} className="col-md-6">
              <div className="card h-100 p-3">
                <h5>{rev.ideaTitle} ({rev.rating}/5)</h5>
                <p>{rev.comment}</p>
                <small className="text-muted">By {rev.author}</small>
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}