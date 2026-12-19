import { useEffect, useState } from 'react';
import Icon from './Icon.jsx';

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
  const host = readableHost(bookmark);
  const title = bookmark.title?.trim() || host;
  const date = formatDate(bookmark.createdAt);
  const tags = bookmark.tags || [];

  useEffect(() => setImageFailed(false), [imageUrl]);

  return (
    <article className="surface-card motion-lift group overflow-hidden">
      <div className="relative aspect-[16/10] overflow-hidden bg-surface-soft">
        {imageUrl && !imageFailed ? (
          <img
            src={imageUrl}
            alt=""
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImageFailed(true)}
            className="motion-image h-full w-full object-cover transition-transform duration-motion-slow ease-standard group-hover:scale-[1.025]"
          />
        ) : (
          <div className="flex h-full items-center justify-center bg-[radial-gradient(ellipse_at_top_left,_var(--tw-gradient-stops))] from-accent-soft via-surface-soft to-[#efece3]">
            <span className="flex h-14 w-14 items-center justify-center rounded-card border border-white/80 bg-white/70 text-accent shadow-sm" aria-hidden="true">
              <Icon name="bookmark" size={23} />
            </span>
          </div>
        )}

        <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          {bookmark.collectionId ? (
            <span className="inline-flex max-w-[72%] items-center gap-1.5 truncate rounded-full border border-white/70 bg-white/90 px-3 py-1.5 text-[11px] font-semibold text-ink shadow-sm backdrop-blur-sm">
              <Icon name="folder" size={13} className="shrink-0 text-accent" />
              <span className="truncate">{collectionName || 'Collection'}</span>
            </span>
          ) : <span />}
          <button
            type="button"
            onClick={() => onToggleFavorite(bookmark)}
            disabled={favoriteUpdating}
            aria-label={bookmark.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
            aria-pressed={Boolean(bookmark.isFavorite)}
            title={bookmark.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
            className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/70 bg-white/90 shadow-sm backdrop-blur-sm transition duration-motion-fast ease-standard hover:scale-105 hover:text-warm disabled:cursor-wait disabled:opacity-60 ${bookmark.isFavorite ? 'text-warm' : 'text-muted-strong'}`}
          >
            <Icon name="star" size={19} filled={Boolean(bookmark.isFavorite)} />
          </button>
        </div>
      </div>

      <div className="p-4 sm:p-5">
        <div className="flex min-w-0 items-center gap-2 text-xs text-muted">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-control bg-accent-soft text-[11px] font-semibold uppercase text-accent" aria-hidden="true">
            {host.charAt(0)}
          </span>
          <span className="min-w-0 flex-1 truncate font-medium text-muted-strong" title={host}>{host}</span>
          {date && <time className="shrink-0 text-[11px] tabular-nums" dateTime={bookmark.createdAt}>{date}</time>}
        </div>

        <h2 className="mt-3 line-clamp-2 min-h-[3.25rem] text-[16px] font-semibold leading-[1.625rem] tracking-[-0.02em] text-ink">
          {title}
        </h2>
        <p className="mt-1.5 line-clamp-2 min-h-10 text-[13px] leading-5 text-muted">
          {bookmark.description?.trim() || 'No description available.'}
        </p>

        {tags.length > 0 && (
          <div aria-label="Bookmark tags" className="mt-3 flex min-h-6 flex-wrap gap-1.5">
            {tags.slice(0, 3).map((tag) => (
              <span key={tag.id} className="rounded-full bg-surface-soft px-2.5 py-1 text-[11px] font-medium text-muted-strong">{tag.name}</span>
            ))}
            {tags.length > 3 && <span className="rounded-full bg-surface-soft px-2.5 py-1 text-[11px] font-medium text-muted">+{tags.length - 3}</span>}
          </div>
        )}

        <div className="mt-4 flex min-h-11 items-center justify-between gap-2 border-t border-line pt-3">
          {bookmarkUrl ? (
            <a
              href={bookmarkUrl}
              target="_blank"
              rel="noopener noreferrer"
              referrerPolicy="no-referrer"
              className="inline-flex min-h-10 min-w-0 items-center gap-1.5 rounded-control pr-2 text-xs font-semibold text-accent transition-colors duration-motion-fast hover:text-accent-hover hover:underline"
              title={bookmark.url}
            >
              <span className="truncate">Open link</span>
              <Icon name="external" size={14} className="shrink-0" />
            </a>
          ) : <span className="text-xs text-muted">Invalid URL</span>}
          <div className="flex shrink-0 items-center gap-1">
            <button type="button" onClick={() => onEdit(bookmark)} className="button-quiet min-h-10 px-2.5 text-xs">Edit</button>
            <button type="button" onClick={() => onDelete(bookmark)} className="inline-flex min-h-10 items-center justify-center rounded-control px-2.5 text-xs font-medium text-danger transition-colors duration-motion-fast hover:bg-danger-soft focus-visible:ring-4 focus-visible:ring-danger/15">Delete</button>
          </div>
        </div>
      </div>
    </article>
  );
}
