
import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

const API = `${import.meta.env.VITE_API_URL || ''}/api`;
const BATCH_SIZE = 17;
const ANCESTRY_URL = 'https://www.ancestry.com/first-name-meaning/';

// Get only the first name for the Ancestry link
function getFirstName(fullName) {
  if (!fullName) return '';
  return fullName.trim().split(/\s+/)[0];
}

// Bubble size: 68–109px
function getBubbleSize(index) {
  return 68 + ((index * 19) % 42);
}

function createBody(index, width, height) {
  const size = getBubbleSize(index);
  const radius = size / 2;

  return {
    x: radius + Math.random() * Math.max(1, width - size),
    y: radius + Math.random() * Math.max(1, height - size),
    vx: (Math.random() - 0.5) * 1.5,
    vy: (Math.random() - 0.5) * 1.5,
    radius,
    size,
  };
}

function Bubble({ person, index, position }) {
  const [hovered, setHovered] = useState(false);

  const fullName = person.name || person.en_name || 'Unknown';
  const firstName = getFirstName(fullName);

  const size = position?.size || getBubbleSize(index);

  const fontSize = Math.max(
    8,
    Math.min(14, size * 0.19, 90 / Math.sqrt(fullName.length))
  );

  // Keep the original Ancestry first-name URL
  const ancestryLink = `${ANCESTRY_URL}${encodeURIComponent(
    firstName.toLowerCase()
  )}`;

  return (
    <div
      className="bubble-slot"
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
        '--size': `${size}px`,
      }}
    >
      <div
        className={`name-bubble ${hovered ? 'expanded' : ''}`}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocus={() => setHovered(true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            setHovered(false);
          }
        }}
      >
        <span
          className="bubble-name"
          tabIndex={0}
          style={{ fontSize: `${fontSize}px` }}
        >
          {fullName}
        </span>

        {hovered && (
          <div className="bubble-details">
            <span className="details-age">
              {person.age !== null &&
              person.age !== undefined &&
              person.age !== ''
                ? `Age ${person.age}`
                : 'Age unknown'}
            </span>

            <span className="details-dob">
              {person.dob
                ? `Born ${person.dob}`
                : person.birthdate
                  ? `Born ${person.birthdate}`
                  : 'Birthdate unknown'}
            </span>

            <a
              href={ancestryLink}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`View the first name meaning of ${firstName} on Ancestry`}
            >
              {firstName} · Ancestry ↗
            </a>
          </div>
        )}
      </div>
    </div>
  );
}

function PhysicsField({ people }) {
  const fieldRef = useRef(null);
  const bodiesRef = useRef([]);
  const [positions, setPositions] = useState([]);

  // Add new bubbles without resetting existing ones
  useEffect(() => {
    const field = fieldRef.current;
    if (!field) return;

    const width = field.clientWidth || 1000;
    const height = field.clientHeight || 900;
    const bodies = bodiesRef.current;

    for (let i = bodies.length; i < people.length; i++) {
      bodies.push(createBody(i, width, height));
    }

    setPositions(
      bodies.map((b) => ({
        x: b.x,
        y: b.y,
        size: b.size,
      }))
    );
  }, [people.length]);

  // Floating physics
  useEffect(() => {
    const field = fieldRef.current;
    if (!field) return;

    let frameId;
    let previousTime = 0;
    let accumulator = 0;
    const STEP = 1 / 60;

    function animate(time) {
      frameId = requestAnimationFrame(animate);

      if (!previousTime) previousTime = time;

      const delta = Math.min((time - previousTime) / 1000, 0.032);
      previousTime = time;
      accumulator += delta;

      if (accumulator < STEP) return;
      accumulator = 0;

      const width = field.clientWidth;
      const height = field.clientHeight;
      const bodies = bodiesRef.current;

      // Move bubbles and bounce off walls
      bodies.forEach((b) => {
        b.x += b.vx;
        b.y += b.vy;

        if (b.x - b.radius < 0) {
          b.x = b.radius;
          b.vx = Math.abs(b.vx);
        } else if (b.x + b.radius > width) {
          b.x = width - b.radius;
          b.vx = -Math.abs(b.vx);
        }

        if (b.y - b.radius < 0) {
          b.y = b.radius;
          b.vy = Math.abs(b.vy);
        } else if (b.y + b.radius > height) {
          b.y = height - b.radius;
          b.vy = -Math.abs(b.vy);
        }
      });

      // Bubble collisions
      for (let i = 0; i < bodies.length; i++) {
        for (let j = i + 1; j < bodies.length; j++) {
          const a = bodies[i];
          const b = bodies[j];

          const dx = b.x - a.x;
          const dy = b.y - a.y;

          const distance = Math.sqrt(dx * dx + dy * dy) || 0.01;
          const minDistance = a.radius + b.radius;

          if (distance < minDistance) {
            const nx = dx / distance;
            const ny = dy / distance;
            const overlap = minDistance - distance;

            a.x -= nx * overlap * 0.51;
            a.y -= ny * overlap * 0.51;
            b.x += nx * overlap * 0.51;
            b.y += ny * overlap * 0.51;

            const relativeVelocity =
              (b.vx - a.vx) * nx +
              (b.vy - a.vy) * ny;

            if (relativeVelocity < 0) {
              const impulse = relativeVelocity * 1.08;

              a.vx += impulse * nx;
              a.vy += impulse * ny;
              b.vx -= impulse * nx;
              b.vy -= impulse * ny;
            }

            a.vx *= 1.002;
            a.vy *= 1.002;
            b.vx *= 1.002;
            b.vy *= 1.002;
          }
        }
      }

      // Speed limits
      bodies.forEach((b) => {
        const speed = Math.sqrt(b.vx * b.vx + b.vy * b.vy);

        if (speed > 2.2) {
          b.vx = (b.vx / speed) * 2.2;
          b.vy = (b.vy / speed) * 2.2;
        }

        if (speed < 0.4) {
          b.vx += (Math.random() - 0.5) * 0.3;
          b.vy += (Math.random() - 0.5) * 0.3;
        }
      });

      setPositions(
        bodies.map((b) => ({
          x: b.x,
          y: b.y,
          size: b.size,
        }))
      );
    }

    frameId = requestAnimationFrame(animate);

    return () => cancelAnimationFrame(frameId);
  }, []);

  const fieldHeight = Math.max(
    900,
    900 + Math.max(0, Math.ceil(people.length / BATCH_SIZE) - 1) * 450
  );

  return (
    <section
      className="field physics-field"
      ref={fieldRef}
      aria-label="Names memorial bubbles"
      style={{ height: `${fieldHeight}px` }}
    >
      {people.map((person, i) => {
        const position = positions[i];
        if (!position) return null;

        return (
          <Bubble
            key={person.id || `${person.name || person.en_name}-${i}`}
            person={person}
            index={i}
            position={position}
          />
        );
      })}
    </section>
  );
}

function App() {
  const [people, setPeople] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [visibleCount, setVisibleCount] = useState(BATCH_SIZE);

  const loadMoreRef = useRef(null);

  // Fetch people from Django
  useEffect(() => {
    let ignore = false;

    fetch(`${API}/people/`)
      .then((response) => {
        if (!response.ok) {
          throw new Error('Unable to load names');
        }
        return response.json();
      })
      .then((data) => {
        if (!ignore) setPeople(data.people || []);
      })
      .catch((err) => {
        if (!ignore) setError(err.message);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, []);

  const visible = people.slice(0, visibleCount);
  const hasMore = visible.length < people.length;

  // Infinite scroll: load 25 more names
  useEffect(() => {
    const sentinel = loadMoreRef.current;
    if (!sentinel || !hasMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount((current) =>
            Math.min(current + BATCH_SIZE, people.length)
          );
        }
      },
      {
        rootMargin: '250px',
        threshold: 0,
      }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [people.length, hasMore]);

  return (
    <main className="page">
      <header className="header">
        <h1 className="title-with-info">
  Letter to Gaza

  <span className="info-wrapper">
    <i className="fa-regular fa-circle-question info-icon"></i>

    <span className="info-tooltip">
      The following is a memoriam to those Palestinians who have passed due to the Israel–Hamas war.
    </span>
  </span>
</h1>

        <p className="intro">
          Every name is a life.
          <span>كل اسم هو حياة.</span>
        </p>

        <p className="instruction">
          Hover over a name to remember a little more.
        </p>
      </header>

      {loading && <p className="status">Gathering names…</p>}

      {error && (
        <p className="status error">
          {error}. Start the Django server and try refreshing.
        </p>
      )}

      {!loading && !error && (
        <>
          <PhysicsField people={visible} />

          <div
            ref={loadMoreRef}
            className="scroll-sentinel"
            aria-live="polite"
          >
            {hasMore ? (
              <p className="status">Scroll for more names…</p>
            ) : (
              <p className="status">
                All names currently available are displayed.
              </p>
            )}
          </div>
        </>
      )}

      <footer>
        <p>
          Names and biographical details are sourced from Tech for
          Palestine’s public dataset. The list is incomplete and may
          omit people whose deaths have not been documented.
        </p>

        <p>
          <a
            href="https://data.techforpalestine.org/docs/killed-in-gaza/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Data &amp; methodology ↗
          </a>
        </p>
      </footer>
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
