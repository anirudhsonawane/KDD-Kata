import "./EventArtwork.css";

const artworkThemes = {
  music: {
    firstLine: "AFTER",
    secondLine: "HOURS.",
    index: "01",
  },
  technology: {
    firstLine: "FUTURE",
    secondLine: "FORWARD_",
    index: "02",
  },
  comedy: {
    firstLine: "GOOD",
    secondLine: "LAUGHS!",
    index: "03",
  },
  arts: {
    firstLine: "ART IN",
    secondLine: "MOTION.",
    index: "04",
  },
  sports: {
    firstLine: "GET SET.",
    secondLine: "GO!",
    index: "05",
  },
  food: {
    firstLine: "FEAST",
    secondLine: "MODE.",
    index: "06",
  },
  default: {
    firstLine: "BE",
    secondLine: "THERE.",
    index: "00",
  },
} as const;

type ArtworkCategory = keyof typeof artworkThemes;

function resolveCategory(category: string): ArtworkCategory {
  const normalized = category.trim().toLowerCase();

  if (Object.prototype.hasOwnProperty.call(artworkThemes, normalized)) {
    return normalized as ArtworkCategory;
  }

  return "default";
}

export interface EventArtworkProps {
  category: string;
  className?: string;
}

export function EventArtwork({ category, className = "" }: EventArtworkProps) {
  const resolvedCategory = resolveCategory(category);

  const theme = artworkThemes[resolvedCategory];

  const classes = ["ticketly-artwork", className].filter(Boolean).join(" ");

  return (
    <div
      className={classes}
      data-testid="event-artwork"
      data-category={resolvedCategory}
      aria-hidden="true"
    >
      <div className="ticketly-artwork__pattern" />

      <div className="ticketly-artwork__header">
        <span>TICKETLY / LIVE</span>
        <span>{theme.index}</span>
      </div>

      <div className="ticketly-artwork__title">
        <span>{theme.firstLine}</span>
        <span>{theme.secondLine}</span>
      </div>

      <div className="ticketly-artwork__footer">
        <span>EXPERIENCE MORE.</span>
        <span>↗</span>
      </div>
    </div>
  );
}
