import { useState } from "react";

export default function ProductGallery({ images, title }) {
  const [index, setIndex] = useState(0);
  const move = (offset) => setIndex((current) => (current + offset + images.length) % images.length);

  return (
    <div className="gallery">
      <img className="product-detail__image gallery__image" src={images[index]}
        alt={images.length > 1 ? title + ", фото " + (index + 1) : title} width="960" height="640" />
      {images.length > 1 && (
        <>
          <button type="button" className="gallery__button gallery__button--prev"
            aria-label="Предыдущее фото" onClick={() => move(-1)}>‹</button>
          <button type="button" className="gallery__button gallery__button--next"
            aria-label="Следующее фото" onClick={() => move(1)}>›</button>
          <div className="gallery__dots">
            {images.map((image, position) => (
              <button key={position} type="button" className={"gallery__dot" + (position === index ? " is-active" : "")}
                aria-label={"Фото " + (position + 1)} aria-pressed={position === index}
                onClick={() => setIndex(position)} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
