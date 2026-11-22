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
    }
  }

  return (
    <main className="container-fluid bg-secondary text-center">
      <div>
        <h1>Followed profiles will go here</h1>
        <p>A web socket of friends' shared ideas and opinions on them will be on this page.</p>
      </div>
    </main>
  );
}