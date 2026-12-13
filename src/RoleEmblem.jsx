import React, { useId } from "react";

// The centre of each drawing is the origin. Reflections, moving leaves and
// shutters share a fixed frame on both screens, even in the narrator's strip.
const star = "M0-12Q2-2 10 0Q2 2 0 12Q-2 2-10 0Q-2-2 0-12Z";
const gold = "#f4ce90";
const navy = "#0b1c2a";
function Mirror({ children }) {
  return (
    <>
      {children}
      <g transform="scale(-1 1)">{children}</g>
    </>
  );
}

function Beast({ id }) {
  const fox = id === "raposa";
  const alpha = id === "alfa";
  return (
    <>
      <g className="role-luna">
        <circle r="41" fill="currentColor" opacity=".58" />
        {id === "lobo-judas" ? (
          <path d="M-5-42L7-13L-4 0L8 16L4 43" stroke={navy} strokeWidth="7" />
        ) : (
          <circle cx="9" cy="-6" r="33" fill="#192339" />
        )}
      </g>
      <g className="role-mark">
        <path
          d={
            fox
              ? "M-34-31L-12-17H12L34-31L29-1L39 10L18 17L0 39L-18 17L-39 10L-29-1Z"
              : "M-32-30L-11-17H11L32-30L29-2L38 15L23 13L27 25L14 22L0 39L-14 22L-27 25L-23 13L-38 15L-29-2Z"
          }
          fill={navy}
          stroke="currentColor"
          strokeWidth="2"
        />
        <Mirror>
          <path d="M-28-23L-15-14L-25-3Z" fill="currentColor" />
          <path
            d="M-14-14L-25-1L-14 1L0 24V-14Z"
            fill="currentColor"
            opacity=".62"
          />
          <path
            d={
              fox
                ? "M-30 9Q-16 0-4 16L0 30L-17 14Z"
                : "M-28 9L-17 6L-5 17L-13 13L-18 16L-17 10Z"
            }
            fill={fox ? "#fbe4bb" : "currentColor"}
          />
          <path d="M-19 0L-6 7L-14 6Z" fill="#ffefc3" />
        </Mirror>
        <path d="M-7 26H7L0 34Z" fill={gold} />
        {alpha && (
          <path d="M-19-34L-7-28L0-40L7-28L19-34L12-20H-12Z" fill={gold} />
        )}
        {fox &&
          [-1, 0, 1].map((s) => (
            <circle key={s} cx={s * 11} cy={s ? -28 : -32} r="3" fill={gold} />
          ))}
      </g>
    </>
  );
}

function Exchange({ id }) {
  return (
    <>
      {[-1, 1].map((s) => (
        <g key={s} transform={`rotate(${s * 14}) translate(${s * 13} 1)`}>
          <g className={s < 0 ? "role-deal-left" : "role-deal-right"}>
            <rect
              x="-20"
              y="-32"
              width="40"
              height="64"
              rx="4"
              fill={navy}
              stroke={gold}
              strokeWidth="2"
            />
            <rect
              x="-16"
              y="-28"
              width="32"
              height="56"
              rx="2"
              fill="#142d47"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <path d="M0-23L12 0L0 23L-12 0Z" fill={navy} stroke={gold} />
            <path d={star} fill="currentColor" />
          </g>
        </g>
      ))}
      {id === "herdeira" && (
        <path
          className="role-mark"
          d="M-26-35L-11-26L0-43L11-26L26-35L18-15H-18Z"
          fill={gold}
          stroke={navy}
          strokeWidth="2"
        />
      )}
      {id === "careto" && (
        <g className="role-mark">
          <path
            d="M-34-29L-15-19L0-24L15-19L34-29L30 0L15 25L0 34L-15 25L-30 0Z"
            fill="#a94134"
            stroke={gold}
            strokeWidth="2"
          />
          <Mirror>
            <path
              d="M-16-16Q-41-14-31-40Q-31-28-12-29Z"
              fill="#24394d"
              stroke={gold}
              strokeWidth="2"
            />
            <path
              d="M-23-8Q-12-11-6 2Q-22 8-23-8Z"
              fill={navy}
              stroke={gold}
              strokeWidth="2"
            />
            <path d="M-23 8L-11 8L-17 15Z" fill="currentColor" />
          </Mirror>
          <path d="M0-14L6 10L-6 10ZM-11 19H11L0 24Z" fill={gold} />
        </g>
      )}
    </>
  );
}

function Scales({ badge }) {
  return (
    <>
      <path d="M0-31V29M-18 32H18M-9 27H9" stroke={gold} strokeWidth="4" />
      <g className="role-scales">
        <path d="M-34-16Q0-25 34-16" stroke="currentColor" strokeWidth="3" />
        <Mirror>
          <path d="M-39 8L-27-17L-15 8Z" stroke={gold} strokeWidth="1.7" />
          <path d="M-43 8H-11Q-27 32-43 8" fill="currentColor" />
        </Mirror>
      </g>
      <circle cy="-20" r="11" fill={navy} stroke={gold} strokeWidth="2" />
      <path
        d={badge ? star : "M-8 0L0-7L8 0L0 7Z"}
        transform="translate(0 -20) scale(.8)"
        fill="currentColor"
      />
    </>
  );
}

function Mark({ id }) {
  switch (id) {
    case "alfa":
    case "lobo-vermelho":
    case "lobo-judas":
    case "raposa":
      return <Beast id={id} />;
    case "careto":
    case "herdeira":
    case "ladrao":
      return <Exchange id={id} />;
    case "inquisidor":
    case "desempate":
      return <Scales badge={id === "desempate"} />;
    case "menino-selvagem":
      return (
        <>
          <path d="M-35-9A36 36 0 0 1 4-36Q-25-27-20-4Z" fill={gold} />
          <g className="role-mark" fill="currentColor">
            <path d="M-8 26Q-33 33-20 11L-8-3Q0-12 8-3L20 11Q33 33 8 26Q0 22-8 26" />
            <Mirror>
              <ellipse
                cx="-23"
                cy="-7"
                rx="6"
                ry="10"
                transform="rotate(-27 -23 -7)"
              />
              <ellipse cx="-8" cy="-19" rx="6" ry="10" />
            </Mirror>
            <path d={star} transform="translate(0 11) scale(.72)" fill={navy} />
          </g>
        </>
      );
    case "javali":
      return (
        <g className="role-mark">
          <path
            d="M-18-15L-38-25L-29-4L-24 18L0 32L24 18L29-4L38-25L18-15L9-25H-9Z"
            fill="#704d35"
            stroke={gold}
            strokeWidth="2"
          />
          <Mirror>
            <path d="M-29-18L-16-11L-23-6Z M-21-3L-9 2L-15 4Z" fill={gold} />
            <path d="M-12 25Q-39 26-37 1Q-32 18-12 13Z" fill="#fae6bd" />
          </Mirror>
          <ellipse
            cy="17"
            rx="17"
            ry="12"
            fill="currentColor"
            stroke={gold}
            strokeWidth="2"
          />
          <Mirror>
            <ellipse cx="-6" cy="17" rx="3" ry="5" fill={navy} />
          </Mirror>
        </g>
      );
    case "menina":
      return (
        <>
          <path d="M-39 0Q0-43 39 0Q0 43-39 0" fill="#f3debc" />
          <circle
            className="role-mark"
            r="18"
            fill="currentColor"
            stroke={navy}
            strokeWidth="3"
          />
          <circle r="9" fill={navy} />
          <circle cx="-5" cy="-6" r="4" fill="white" />
          <Mirror>
            <path
              className="role-curtain"
              d="M-37-23L-10-37Q-21-5-36 0L-20 35L-37 22Z"
              fill="#3d486f"
              stroke={gold}
              strokeWidth="2"
            />
          </Mirror>
        </>
      );
    case "cacador":
      return (
        <g className="role-mark">
          <circle r="39" fill="#6a2c2d" stroke={gold} strokeWidth="2" />
          <circle r="34" fill="none" stroke="#d76953" strokeWidth="2" />
          <Mirror>
            <path
              d="M0 24Q-37 4-21-18M-24-9L-13-15L-10-24M-17 10L-12-3"
              stroke={gold}
              strokeWidth="3.5"
            />
          </Mirror>
          <path d={star} fill="currentColor" />
        </g>
      );
    case "prisao":
      return (
        <>
          <path
            d="M-30 30V-4A30 30 0 0 1 30-4V30Z"
            stroke={gold}
            fill={navy}
            strokeWidth="4"
          />
          <g className="role-bars" stroke="currentColor" strokeWidth="4">
            <path d="M0-33V27M-15-28V27M15-28V27M-27-5H27M-27 16H27" />
          </g>
          <rect x="-9" y="-5" width="18" height="20" rx="3" fill={gold} />
          <path d="M0 2v7" stroke={navy} strokeWidth="4" />
        </>
      );
    case "imunidade":
      return (
        <g className="role-mark">
          <path
            d="M0-36L31-24V0Q30 26 0 38Q-30 26-31 0V-24Z"
            stroke={gold}
            strokeWidth="2.5"
            fill="#1e6f73"
          />
          <path d="M0-29L24-19V0Q22 21 0 31Z" fill={navy} opacity=".56" />
          <path d={star} transform="scale(1.7)" fill="currentColor" />
        </g>
      );
    case "medium":
      return (
        <>
          <path
            d="M-34-5L0-29L34-5V28H-34Z"
            fill="#473e67"
            stroke={gold}
            strokeWidth="2"
          />
          <g className="role-letter">
            <rect
              x="-22"
              y="-30"
              width="44"
              height="51"
              rx="2"
              fill="#efd5a2"
              stroke="#a57b45"
              strokeWidth="1.5"
            />
            <path
              d={star}
              transform="translate(0 -16) scale(.8)"
              fill="#7f5685"
            />
          </g>
          <path
            d="M-34-5L0 10L34-5V28H-34Z"
            fill="#443559"
            stroke={gold}
            strokeWidth="2"
          />
          <path d="M-34 28L0 5L34 28" stroke={gold} strokeWidth="2" />
          <circle
            cy="9"
            r="7"
            fill="currentColor"
            stroke={gold}
            strokeWidth="2"
          />
        </>
      );
    case "sucessor":
      return (
        <g className="role-mark">
          <Mirror>
            <path
              d="M-20 2L-29 36L-16 31L-7 39L-2 9Z"
              fill="#bc5842"
              stroke={gold}
              strokeWidth="1.5"
            />
          </Mirror>
          <circle cy="-7" r="27" fill="#b8813e" stroke={gold} strokeWidth="3" />
          <circle cy="-7" r="21" fill={navy} stroke={gold} strokeWidth="1.5" />
          <path d={star} transform="translate(0 -7) scale(1.5)" fill={gold} />
        </g>
      );
  }
}

export function RoleEmblem({ id, stage, animate }) {
  const uid = useId();
  return (
    <svg
      viewBox="-145 -65 290 130"
      aria-hidden="true"
      className={`role-emblem ${stage}${animate ? " playing" : ""}`}
      fill="none"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <defs>
        <radialGradient id={uid}>
          <stop stopColor="currentColor" stopOpacity=".31" />
          <stop offset="1" stopColor={navy} stopOpacity=".5" />
        </radialGradient>
      </defs>
      <circle r="53" fill={`url(#${uid})`} stroke="#dca76266" />
      <circle r="59" stroke={gold} opacity=".66" strokeDasharray="1 5" />
      <circle
        r="53"
        className="role-orbit"
        pathLength="1"
        transform="rotate(-90)"
        strokeWidth="2.7"
        stroke="currentColor"
      />
      <g className="role-rays">
        <Mirror>
          <path
            d="M-136 0H-90M-69 0H-53M-84-12L-66-19M-84 12L-66 19"
            stroke={gold}
            opacity=".66"
          />
          <path d={star} transform="translate(-79 0)" fill={gold} />
          <path
            d={star}
            transform="translate(-50 -36) scale(.58)"
            fill="currentColor"
          />
          <path d={star} transform="translate(-47 39) scale(.45)" fill={gold} />
        </Mirror>
      </g>
      <g className="role-art">
        <Mark id={id} />
      </g>
    </svg>
  );
}
