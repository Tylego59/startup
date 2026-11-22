import React, { useState, useEffect } from 'react';

export function Ideas() {
  const [ideas, setIdeas] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/ideas')
      .then((res) => {
        if (!res.ok) {
          throw new Error("Please log in to view your saved ideas.");
        }
        return res.json();
      })
      .then((data) => setIdeas(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function handleDelete(id){
    const res = await fetch('/api/ideas/${id', {method: 'DELETE'});
    if (res.ok){
      const updated = await res.json();
      setIdeas(updated);
    }
  }

  return (
    <main className="container-fluid bg-secondary text-center py-4">
      <div className="container">
        <h1>Saved Ideas</h1>

        {loading && <p className="text-white mt-3">Loading saved ideas...</p>}
        {error && <div className="alert alert-warning mt-3">{error}</div>}

        {!loading && !error && ideas.length === 0 && (
          <p className="text-white mt-3">No saved ideas yet. Take the quiz in Generator to create one!</p>
        )}

        <div className="row g-3 mt-2 text-start">
          {ideas.map((item) => (
            <div key={item.id} className="col-md-6">
              <div className="card h-100 p-3">
                <h4>{item.title}</h4>
                {item.estimatedCost && (
                  <p className="small text-muted mb-1">Estimated Cost: {item.estimatedCost}</p>
                )}
                <p>{item.description}</p>
                {item.proTip && <p className="small text-secondary">Tip: {item.proTip}</p>}
                <button
                  type="button"
                  className="btn btn-sm btn-outline-danger align-self-start mt-auto"
                  onClick={() => handleDelete(item.id)}
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}