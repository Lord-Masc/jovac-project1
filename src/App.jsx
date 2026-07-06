import { useEffect, useMemo, useState } from 'react';

const API_URL = 'https://demohotelsapi.pythonanywhere.com/hotels/';
const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80';

const cityOptions = ['All Cities', 'Ahmedabad', 'Bengaluru', 'Chennai', 'Delhi', 'Goa', 'Gurgaon', 'Hyderabad', 'Jaipur', 'Kolkata', 'Mumbai', 'Noida', 'Pune'];
const sortOptions = [
  { value: 'featured', label: 'Featured' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'rating-desc', label: 'Rating: High to Low' },
];

function formatPrice(value) {
  const numberValue = Number.parseFloat(value);
  if (Number.isNaN(numberValue)) return value;
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(numberValue);
}

function Stars({ rating }) {
  const filled = Math.round(rating || 0);
  return (
    <span className="stars" aria-label={`Rating ${rating ?? 'n/a'} out of 5`}>
      {'★★★★★'.split('').map((star, index) => (
        <span key={index} className={index < filled ? 'star filled' : 'star'}>
          {star}
        </span>
      ))}
    </span>
  );
}

function HotelCard({ hotel, onSelect }) {
  const image = hotel.thumbnail || hotel.photos?.[0] || FALLBACK_IMAGE;

  return (
    <article className="hotel-card">
      <button className="card-image-wrap" onClick={() => onSelect(hotel)}>
        <img
          className="card-image"
          src={image}
          alt={hotel.name}
          onError={(event) => {
            event.currentTarget.src = FALLBACK_IMAGE;
          }}
        />
        <span className="card-price">{formatPrice(hotel.price)}</span>
      </button>

      <div className="card-body">
        <div className="card-title-row">
          <div>
            <h3>{hotel.name}</h3>
            <p>{hotel.location}</p>
          </div>
          <div className="rating-pill">
            <Stars rating={hotel.rating} />
            <span>{Number(hotel.rating || 0).toFixed(1)}</span>
          </div>
        </div>

        <p className="card-description">{hotel.description}</p>

        <div className="card-meta">
          <span>{hotel.location}</span>
          <button className="text-button" onClick={() => onSelect(hotel)}>
            View details
          </button>
        </div>
      </div>
    </article>
  );
}

function HotelModal({ hotel, onClose }) {
  if (!hotel) return null;

  const gallery = [hotel.thumbnail, ...(hotel.photos || [])].filter(Boolean);

  return (
    <div className="modal-backdrop" onClick={onClose} role="presentation">
      <section className="modal" onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true" aria-label={`${hotel.name} details`}>
        <button className="modal-close" onClick={onClose} aria-label="Close hotel details">
          ×
        </button>

        <div className="modal-hero">
          <img
            src={gallery[0] || FALLBACK_IMAGE}
            alt={hotel.name}
            onError={(event) => {
              event.currentTarget.src = FALLBACK_IMAGE;
            }}
          />
          <div className="modal-hero-copy">
            <p>{hotel.location}</p>
            <h2>{hotel.name}</h2>
            <div className="modal-stats">
              <span>{formatPrice(hotel.price)}</span>
              <span>{Number(hotel.rating || 0).toFixed(1)} / 5</span>
            </div>
          </div>
        </div>

        <div className="modal-content">
          <p>{hotel.description}</p>

          <div className="modal-gallery">
            {gallery.slice(0, 4).map((src, index) => (
              <img
                key={`${src}-${index}`}
                src={src}
                alt={`${hotel.name} ${index + 1}`}
                onError={(event) => {
                  event.currentTarget.src = FALLBACK_IMAGE;
                }}
              />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

export default function App() {
  const [hotels, setHotels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('All Cities');
  const [sort, setSort] = useState('featured');
  const [selectedHotel, setSelectedHotel] = useState(null);

  useEffect(() => {
    let ignore = false;

    async function loadHotels() {
      try {
        setLoading(true);
        setError('');

        const response = await fetch(API_URL);
        if (!response.ok) {
          throw new Error(`Request failed with status ${response.status}`);
        }

        const payload = await response.json();
        const nextHotels = Array.isArray(payload?.data) ? payload.data : [];

        if (!ignore) {
          setHotels(nextHotels);
        }
      } catch (fetchError) {
        if (!ignore) {
          setError(fetchError.message || 'Failed to load hotels.');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadHotels();

    return () => {
      ignore = true;
    };
  }, []);

  const filteredHotels = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    const items = hotels.filter((hotel) => {
      const matchesQuery =
        !normalizedQuery ||
        hotel.name?.toLowerCase().includes(normalizedQuery) ||
        hotel.location?.toLowerCase().includes(normalizedQuery) ||
        hotel.description?.toLowerCase().includes(normalizedQuery);

      const matchesCity = city === 'All Cities' || hotel.location === city;

      return matchesQuery && matchesCity;
    });

    const sorted = [...items];

    if (sort === 'price-asc') {
      sorted.sort((left, right) => Number(left.price) - Number(right.price));
    } else if (sort === 'price-desc') {
      sorted.sort((left, right) => Number(right.price) - Number(left.price));
    } else if (sort === 'rating-desc') {
      sorted.sort((left, right) => Number(right.rating) - Number(left.rating));
    }

    return sorted;
  }, [city, hotels, query, sort]);

  const stats = useMemo(() => {
    const total = hotels.length;
    const averageRating = total
      ? (hotels.reduce((sum, hotel) => sum + Number(hotel.rating || 0), 0) / total).toFixed(1)
      : '0.0';
    const averagePrice = total
      ? formatPrice(hotels.reduce((sum, hotel) => sum + Number(hotel.price || 0), 0) / total)
      : formatPrice(0);

    return { total, averageRating, averagePrice };
  }, [hotels]);

  return (
    <main className="app-shell">
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">Hotel Search API Playground</p>
          <h1>Find the right stay without leaving the page.</h1>
          <p className="hero-text">
            Browse the live hotel API with quick search, city filters, sorting, and a clean detail view built in React.
          </p>

          <div className="hero-stats">
            <div>
              <strong>{stats.total}</strong>
              <span>Hotels</span>
            </div>
            <div>
              <strong>{stats.averageRating}</strong>
              <span>Avg rating</span>
            </div>
            <div>
              <strong>{stats.averagePrice}</strong>
              <span>Avg price</span>
            </div>
          </div>
        </div>

        <div className="hero-panel">
          <div className="hero-panel-card accent-card">
            <p>Live API</p>
            <h2>Responsive, simple, and data-driven.</h2>
            <span>Connected to demohotelsapi.pythonanywhere.com/hotels/</span>
          </div>
        </div>
      </section>

      <section className="toolbar">
        <label className="input-group search-group">
          <span>Search</span>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by hotel, city, or description" />
        </label>

        <label className="input-group">
          <span>City</span>
          <select value={city} onChange={(event) => setCity(event.target.value)}>
            {cityOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>

        <label className="input-group">
          <span>Sort</span>
          <select value={sort} onChange={(event) => setSort(event.target.value)}>
            {sortOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </section>

      <section className="results-header">
        <div>
          <p className="section-label">Results</p>
          <h2>{loading ? 'Loading hotels...' : `${filteredHotels.length} hotels found`}</h2>
        </div>
        <button className="reset-button" onClick={() => {
          setQuery('');
          setCity('All Cities');
          setSort('featured');
        }}>
          Reset filters
        </button>
      </section>

      {error ? <div className="state-card error-card">{error}</div> : null}
      {loading ? <div className="state-card">Fetching the hotel list from the live API...</div> : null}

      {!loading && !error && filteredHotels.length === 0 ? (
        <div className="state-card">No hotels match your current filters.</div>
      ) : null}

      <section className="grid">
        {filteredHotels.map((hotel) => (
          <HotelCard key={hotel.id} hotel={hotel} onSelect={setSelectedHotel} />
        ))}
      </section>

      <HotelModal hotel={selectedHotel} onClose={() => setSelectedHotel(null)} />
    </main>
  );
}