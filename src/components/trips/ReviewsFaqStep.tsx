import { HelpCircle, MessageSquareQuote, Plus, Trash2, UserRound } from 'lucide-react'
import { useState } from 'react'

import type { TripCaptain, TripFaq, TripReview } from '../../api/types'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { Field } from '../ui/Field'
import { StarRating } from './StarRating'

interface ReviewsFaqStepProps {
  reviews: TripReview[]
  tripCaptain: TripCaptain
  faqs: TripFaq[]
  onReviewsChange: (reviews: TripReview[]) => void
  onCaptainChange: (captain: TripCaptain) => void
  onFaqsChange: (faqs: TripFaq[]) => void
}

export function ReviewsFaqStep({
  reviews,
  tripCaptain,
  faqs,
  onReviewsChange,
  onCaptainChange,
  onFaqsChange,
}: ReviewsFaqStepProps) {
  const [reviewerName, setReviewerName] = useState('')
  const [reviewTitle, setReviewTitle] = useState('')
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewComment, setReviewComment] = useState('')
  const [reviewError, setReviewError] = useState('')
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [faqError, setFaqError] = useState('')

  const addReview = () => {
    if (reviewerName.trim().length < 2 || !reviewComment.trim()) {
      setReviewError('Reviewer name and review text are required.')
      return
    }
    onReviewsChange([
      ...reviews,
      {
        id: crypto.randomUUID(),
        reviewerName: reviewerName.trim(),
        rating: reviewRating,
        title: reviewTitle.trim(),
        comment: reviewComment.trim(),
      },
    ])
    setReviewerName('')
    setReviewTitle('')
    setReviewRating(5)
    setReviewComment('')
    setReviewError('')
  }

  const addFaq = () => {
    if (question.trim().length < 3 || !answer.trim()) {
      setFaqError('Add both a question and an answer.')
      return
    }
    onFaqsChange([
      ...faqs,
      {
        id: crypto.randomUUID(),
        question: question.trim(),
        answer: answer.trim(),
      },
    ])
    setQuestion('')
    setAnswer('')
    setFaqError('')
  }

  return (
    <div className="trip-step-stack">
      <section className="trip-social-card">
        <div className="trip-vibe-head">
          <span className="trip-vibe-icon">
            <UserRound size={19} />
          </span>
          <div>
            <h3>Trip captain</h3>
            <p>Attach the captain who will host this departure.</p>
          </div>
          <Badge tone="neutral">Captain service pending</Badge>
        </div>
        <div className="form-grid three-columns">
          <Field label="Captain name" htmlFor="trip-captain-name">
            <input
              id="trip-captain-name"
              className="input"
              value={tripCaptain.name}
              onChange={(event) =>
                onCaptainChange({ ...tripCaptain, name: event.target.value })
              }
              placeholder="e.g. Rahul Nair"
            />
          </Field>
          <Field label="Phone" htmlFor="trip-captain-phone">
            <input
              id="trip-captain-phone"
              className="input"
              value={tripCaptain.phone}
              onChange={(event) =>
                onCaptainChange({ ...tripCaptain, phone: event.target.value })
              }
            />
          </Field>
          <Field label="Email" htmlFor="trip-captain-email">
            <input
              id="trip-captain-email"
              className="input"
              type="email"
              value={tripCaptain.email}
              onChange={(event) =>
                onCaptainChange({ ...tripCaptain, email: event.target.value })
              }
            />
          </Field>
        </div>
      </section>

      <section className="trip-social-card">
        <div className="trip-vibe-head">
          <span className="trip-vibe-icon">
            <MessageSquareQuote size={19} />
          </span>
          <div>
            <h3>Reviews</h3>
            <p>Manually seed reviews now; Review Management Service syncing comes later.</p>
          </div>
          <Badge tone="neutral">{reviews.length} added</Badge>
        </div>

        <div className="trip-review-form">
          <div className="form-grid two-columns">
            <Field label="Reviewer name" htmlFor="trip-review-name">
              <input
                id="trip-review-name"
                className="input"
                value={reviewerName}
                onChange={(event) => setReviewerName(event.target.value)}
                placeholder="e.g. Ananya Rao"
              />
            </Field>
            <Field label="Review title" htmlFor="trip-review-title">
              <input
                id="trip-review-title"
                className="input"
                value={reviewTitle}
                onChange={(event) => setReviewTitle(event.target.value)}
                placeholder="Optional headline"
              />
            </Field>
          </div>
          <div className="trip-review-form-row">
            <span>Rating</span>
            <StarRating
              value={reviewRating}
              onChange={setReviewRating}
              size={18}
              label="Review rating"
            />
          </div>
          <Field label="Review text" htmlFor="trip-review-comment">
            <textarea
              id="trip-review-comment"
              className="textarea"
              rows={3}
              value={reviewComment}
              onChange={(event) => setReviewComment(event.target.value)}
              placeholder="What did the traveller say?"
            />
          </Field>
          {reviewError ? <p className="field-error">{reviewError}</p> : null}
          <div className="trip-social-actions">
            <Button variant="secondary" icon={<Plus size={14} />} onClick={addReview}>
              Add review
            </Button>
          </div>
        </div>

        {reviews.length ? (
          <div className="trip-review-list">
            {reviews.map((review) => (
              <article className="trip-review-item" key={review.id}>
                <div className="trip-review-head">
                  <div>
                    <strong>{review.reviewerName}</strong>
                    <StarRating value={review.rating} size={13} />
                  </div>
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={`Remove review by ${review.reviewerName}`}
                    onClick={() =>
                      onReviewsChange(reviews.filter((item) => item.id !== review.id))
                    }
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                {review.title ? <h4>{review.title}</h4> : null}
                <p>{review.comment}</p>
              </article>
            ))}
          </div>
        ) : (
          <div className="trip-empty-inline">No reviews added yet.</div>
        )}
      </section>

      <section className="trip-social-card">
        <div className="trip-vibe-head">
          <span className="trip-vibe-icon">
            <HelpCircle size={19} />
          </span>
          <div>
            <h3>Trip FAQ</h3>
            <p>Answer the questions travellers ask before booking.</p>
          </div>
          <Badge tone="neutral">{faqs.length} added</Badge>
        </div>

        <div className="trip-faq-form">
          <Field label="Question" htmlFor="trip-faq-question">
            <input
              id="trip-faq-question"
              className="input"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="e.g. Is airport pickup included?"
            />
          </Field>
          <Field label="Answer" htmlFor="trip-faq-answer">
            <textarea
              id="trip-faq-answer"
              className="textarea"
              rows={2}
              value={answer}
              onChange={(event) => setAnswer(event.target.value)}
              placeholder="Add the answer travellers should see."
            />
          </Field>
          {faqError ? <p className="field-error">{faqError}</p> : null}
          <div className="trip-social-actions">
            <Button variant="secondary" icon={<Plus size={14} />} onClick={addFaq}>
              Add FAQ
            </Button>
          </div>
        </div>

        {faqs.length ? (
          <div className="trip-faq-list">
            {faqs.map((faq) => (
              <article className="trip-faq-item" key={faq.id}>
                <div>
                  <strong>{faq.question}</strong>
                  <p>{faq.answer}</p>
                </div>
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`Remove FAQ ${faq.question}`}
                  onClick={() => onFaqsChange(faqs.filter((item) => item.id !== faq.id))}
                >
                  <Trash2 size={14} />
                </button>
              </article>
            ))}
          </div>
        ) : (
          <div className="trip-empty-inline">No FAQs added yet.</div>
        )}
      </section>
    </div>
  )
}
