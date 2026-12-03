import React, {useState, useEffect} from 'react';

const QUIZ_QUESTIONS = [
  {
    id: "vibe",
    prompt: "What kind of vibe are you feeling?",
    options: ["Cozy & Chill", "Active & Adventurous", "Creative & Artsy", "Foodie & Sweet Treats", "Competitive & Games"],
  },
  {
    id: 'budget',
    prompt: "What's the budget for this date?",
    options: ["Free ($0)", "Cheap ($5-$15)", "Something Nice ($20-$40)", "Fancy ($50+)"],
  },
  {
    id: "setting",
    prompt: "Indoor or Outdoor?",
    options: ["Indoors", "Outdoors", "Either works!"],
  },
  {
    id: "timeOfDay",
    prompt: "When are you going?",
    options: ["Morning / Brunch", "Afternoon", "Evening / Night", "Late Night"],
  },
];

export function Generator() {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(false);
  const [idea, setIdea] = useState(null);
  const [error, setError] = useState('');


  async function handleOptionClick(optionValue){
    const currentQuestion = QUIZ_QUESTIONS[step];
    const updatedAnswers = { ...answers, [currentQuestion.id]: optionValue };
    setAnswers(updatedAnswers);

    if (step + 1 < QUIZ_QUESTIONS.length) {
      setStep(step + 1);
    } else {
      await submitQuiz(updatedAnswers);
    }
  }

  async function submitQuiz(finalAnswers) {
    setLoading(true);
    setError('');

    try {
      const response = await fetch("/api/quiz/recommend", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({answers: finalAnswers }),
      });

      if (!response.ok) {
        throw new Error("Could not generate date idea. Please log in first.");
      }

      const data = await response.json();
      setIdea(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function resetQuiz(){
    setStep(0);
    setAnswers({});
    setIdea(null);
    setError('');
  }

  const currentQuestion = QUIZ_QUESTIONS[step];

  return (
    <main className="container-fluid bg-secondary text-center py-4">
      <div className="container">
        <h1>Date Idea Generator</h1>

        {error && <div className="alert alert-danger">{error}</div>}

        {loading && (
          <div className="card p-5 my-3 text-center gemini-loading-card">
            <div className="gemini-loader-wrapper mb-3">
              <div className="gemini-spinner-ring"></div>
              <span className="gemini-heart-pulse">❤️</span>
            </div>
            <h4 className="mb-2" style={{color: '#e9d5ff'}}>
              Generating your perfect date...
            </h4>
            <p className="mb-0 small" style={{color: '#b8b3cc'}}>
              Gemini is matching your vibe, budget, and setting
            </p>
          </div>
        )}

        {!loading && !idea && (
          <div className="card p-4 my-3 text-start">
            <div className="d-grid gap-2 mt-3">
              Question {step + 1} of {QUIZ_QUESTIONS.length}
            </div>
            <h4>{currentQuestion.prompt}</h4>
            <div className="d-grid gap-2 mt-3">
              {currentQuestion.options.map((option) => (
                <button
                  key={option}
                  type="button"
                  className="btn btn-outline-primary text-start"
                  onClick={() => handleOptionClick(option)}
                >
                  {option}
                </button>
              ))}
            </div>
            {step > 0 && (
              <button
                type="button"
                className="btn btn-link mt-3 align-self-start"
                onClick={() => setStep(step - 1)}
              >
                ← Back
              </button>
            )}
          </div>
        )}

        {!loading && idea && (
          <div className="card p-4 my-3 text-start">
            <h3>{idea.title}</h3>
            <p>Estimated Cost: {idea.estimatedCost}</p>
            <p>{idea.description}</p>
            {idea.proTip && (
              <div className="alert alert-info mb-3">
                <strong>Tip:</strong> {idea.proTip}
              </div>
            )}
            <div className="d-flex gap-2">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => submitQuiz(answers)}
              >
                Generate Another
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={resetQuiz}
              >
                Retake Quiz
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}