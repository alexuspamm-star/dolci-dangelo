import { useState, type FormEvent } from 'react';
import { useShop } from '../store/ShopContext';
import { Stars } from './Stars';
import { longDate, todayISO } from '../utils';
import type { WeekHours } from '../types';

export function Reviews() {
  const { state, addReview } = useShop();
  const [author, setAuthor] = useState('');
  const [rating, setRating] = useState(5);
  const [text, setText] = useState('');
  const [sent, setSent] = useState(false);

  const reviews = state.reviews;
  const average = reviews.length
    ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
    : 0;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!author.trim() || !text.trim()) return;
    addReview({
      author: author.trim(),
      rating,
      text: text.trim(),
      date: todayISO(),
    });
    setAuthor('');
    setText('');
    setRating(5);
    setSent(true);
  };

  return (
    <section className="reviews" id="recensioni">
      <div className="section-head">
        <div>
          <p className="kicker">Recensioni</p>
          <h2 className="section-title">Le parole dei nostri clienti</h2>
        </div>
        <div className="reviews__score">
          <strong>{average ? average.toFixed(1).replace('.', ',') : '—'}</strong>
          <div>
            <Stars rating={Math.round(average)} size={15} />
            <span>{reviews.length} recensioni</span>
          </div>
        </div>
      </div>

      <div className="reviews__grid">
        <div className="reviews__list">
          {reviews.length === 0 && <p className="empty-note">Ancora nessuna recensione.</p>}
          {reviews.slice(0, 6).map((review) => (
            <article className="review" key={review.id}>
              <header>
                <span className="review__avatar" aria-hidden="true">
                  {review.author.slice(0, 1).toUpperCase()}
                </span>
                <div>
                  <strong>{review.author}</strong>
                  <span className="review__date">{longDate(review.date)}</span>
                </div>
                <Stars rating={review.rating} />
              </header>
              <p>{review.text}</p>
            </article>
          ))}
        </div>

        <form className="review-form" onSubmit={submit}>
          <h3>Lascia una recensione</h3>
          <p className="review-form__lede">
            Raccontaci com'è andata: il tuo parere aiuta la pasticceria a migliorare.
          </p>

          <label className="field">
            <span>Il tuo nome</span>
            <input
              type="text"
              value={author}
              onChange={(event) => setAuthor(event.target.value)}
              placeholder="Es. Marta C."
              required
              maxLength={40}
            />
          </label>

          <fieldset className="rating-field">
            <legend>Valutazione</legend>
            <div className="rating-buttons">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  className={value <= rating ? 'is-on' : ''}
                  onClick={() => setRating(value)}
                  aria-label={`${value} stelle`}
                  aria-pressed={value === rating}
                >
                  ★
                </button>
              ))}
            </div>
          </fieldset>

          <label className="field">
            <span>La tua recensione</span>
            <textarea
              value={text}
              onChange={(event) => setText(event.target.value)}
              rows={4}
              placeholder="Com'era il dolce? Come ti sei trovato con la prenotazione?"
              required
              maxLength={400}
            />
          </label>

          <button type="submit" className="btn btn--primary btn--block">
            Pubblica recensione
          </button>
          {sent && (
            <p className="form-success" role="status">
              Grazie! La recensione è stata pubblicata.
            </p>
          )}
        </form>
      </div>
    </section>
  );
}
export const defaultHours: WeekHours = {
  '0': { closed: false, windows: [{ from: '08:00', to: '13:00' }] },
  '1': { closed: false, windows: [{ from: '07:30', to: '13:00' }] },
  '2': { closed: false, windows: [{ from: '07:30', to: '19:30' }] },
  '3': { closed: false, windows: [{ from: '07:30', to: '19:30' }] },
  '4': { closed: false, windows: [{ from: '07:30', to: '19:30' }] },
  '5': { closed: false, windows: [{ from: '07:30', to: '19:30' }] },
  '6': { closed: false, windows: [{ from: '07:30', to: '19:30' }] },
};
