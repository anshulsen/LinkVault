import { useEffect, useState } from 'react';

function toHttpUrl(value) {
  if (!value) return null;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

function readableHost(bookmark) {
  if (bookmark.domain) return bookmark.domain;
  try {
    return new URL(bookmark.url).hostname;
  } catch {
    return bookmark.url;
  }
}

function formatDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(date);
}

export default function BookmarkCard({ bookmark, collectionName, onEdit, onDelete, onToggleFavorite, favoriteUpdating }) {
  const [imageFailed, setImageFailed] = useState(false);
  const imageUrl = toHttpUrl(bookmark.imageUrl);
  const bookmarkUrl = toHttpUrl(bookmark.url);
  const title = bookmark.title?.trim() || readableHost(bookmark);
  const date = formatDate(bookmark.createdAt);

  useEffect(() => setImageFailed(false), [imageUrl]);

  return (
    <article className="group overflow-hidden rounded-2xl border border-line bg-white shadow-card transition duration-200 hover:-translate-y-0.5 hover:border-[#d9ded5] hover:shadow-lg">
      <div className="relative aspect-[16/9] overflow-hidden bg-[#eef1eb]">
        {imageUrl && !imageFailed ? (
          <img
            src={imageUrl}
            alt=""
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImageFailed(true)}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.025]"
          />
        ) : (
          <div className="flex h-full items-center justify-center bg-gradient-to-br from-[#edf1e9] via-[#f7f5ed] to-[#e6ece5]">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/80 bg-white/70 text-2xl text-accent shadow-sm" aria-hidden="true">↗</span>
          </div>
        )}
        {bookmark.collectionId && (
          <span className="absolute left-3 top-3 rounded-full border border-white/70 bg-white/90 px-2.5 py-1 text-[11px] font-medium text-ink shadow-sm">
            {collectionName || 'Collection'}
          </span>
        )}
        <button
          type="button"
          onClick={() => onToggleFavorite(bookmark)}
          disabled={favoriteUpdating}
          aria-label={bookmark.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
          aria-pressed={Boolean(bookmark.isFavorite)}
          title={bookmark.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border border-white/70 bg-white/90 text-lg text-[#9b7650] shadow-sm transition hover:scale-105 disabled:opacity-60"
        >
          <span aria-hidden="true">{bookmark.isFavorite ? '★' : '☆'}</span>
        </button>
      </div>

      <div className="p-4 sm:p-5">
        <div className="flex min-w-0 items-center gap-2 text-xs text-muted">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-accent-soft text-[10px] font-semibold uppercase text-accent">
            {readableHost(bookmark).charAt(0)}
          </span>
          <span className="truncate">{readableHost(bookmark)}</span>
          {date && <><span aria-hidden="true">·</span><time dateTime={bookmark.createdAt}>{date}</time></>}
        </div>

        <h2 className="mt-3 line-clamp-2 min-h-12 text-[15px] font-semibold leading-6 tracking-[-0.015em] text-ink">
          {bookmark.title?.trim() || title}
        </h2>
        <p className="mt-1.5 line-clamp-3 min-h-[3.75rem] text-sm leading-5 text-muted">
          {bookmark.description?.trim() || 'No description available.'}
        </p>

        <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-3">
          {bookmarkUrl ? (
            <a
              href={bookmarkUrl}
              target="_blank"
              rel="noopener noreferrer"
              referrerPolicy="no-referrer"
              className="min-w-0 truncate text-xs font-medium text-accent hover:underline"
              title={bookmark.url}
            >
              Open link <span aria-hidden="true">↗</span>
            </a>
          ) : <span className="text-xs text-muted">Invalid URL</span>}
          <div className="flex shrink-0 items-center gap-1">
            <button type="button" onClick={() => onEdit(bookmark)} className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted transition hover:bg-accent-soft hover:text-accent">
              Edit
            </button>
            <button type="button" onClick={() => onDelete(bookmark)} className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted transition hover:bg-red-50 hover:text-red-700">
              Delete
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
