import React from 'react';
export const palette = [
  ['#f7e5e8', '#822947'],
  ['#dfece9', '#24675f'],
  ['#f8ebce', '#81551d'],
  ['#dfece3', '#2d6752'],
  ['#f5ead8', '#87532f'],
];
export function Art({ i }) {
  const [bg, ink] = palette[i];
  return (
    <svg
      className="art"
      aria-hidden="true"
      viewBox="0 0 160 120"
      fill="none"
      stroke={ink}
      strokeWidth="1.7"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <g strokeWidth=".7" opacity=".17">
        {Array.from({ length: 15 }, (_, j) => (
          <path key={j} d={'M' + j * 12 + ' 0v120 M0 ' + j * 12 + 'h160'} />
        ))}
      </g>
      {i === 0 ? (
        <g transform="rotate(-16 85 64)">
          <circle cx="83" cy="64" r="41" fill={bg} />
          <path d="M83 64V23a41 41 0 0 1 35.5 61.5Z" fill={ink} fillOpacity=".68" />
          <path d="M83 64 47.5 84.5 83 105Z" fill={ink} fillOpacity=".24" />
          <path d="M83 23v82M47.5 43.5l71 41m0-41-71 41" />
          <path d="M86 16A47 47 0 0 1 127 84" strokeDasharray="3 4" />
          <circle cx="83" cy="64" r="2.5" fill={ink} />
        </g>
      ) : i === 1 ? (
        <g>
          <path d="M22 78h119m-7-5 7 5-7 5M74 114V9m-5 7 5-7 5 7" />
          <path d="M26 17Q76 188 129 15" strokeWidth="3" />
          <path d="M44 78V42h30m36 36V56H74" strokeDasharray="4 4" />
          {[
            [49, 78],
            [104, 78],
            [76, 102],
          ].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="4" fill={ink} />
          ))}
        </g>
      ) : i === 2 ? (
        <g transform="rotate(9 85 63)">
          <path d="M34 95 84 14l45 81Z" fill={ink} fillOpacity=".10" />
          <path d="M84 14v81m-50 0 78-31m17 31L57 57" strokeDasharray="4 4" />
          <path d="M84 85h10v10M46 76q17 6 16 19" />
          <circle cx="83" cy="68" r="47" strokeWidth="1" />
          {[
            [34, 95],
            [84, 14],
            [129, 95],
          ].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="3" fill={ink} />
          ))}
        </g>
      ) : i === 3 ? (
        <g>
          <path
            d="M47 121Q87 80 117 13M65 100Q32 58 57 28q30 28 8 72ZM80 78q35-37 61-22-18 36-61 22ZM96 51Q78 19 113 4q12 22-17 47ZM59 108q34-24 59 0-29 21-59 0Z"
            fill={ink}
            fillOpacity=".13"
          />
          <path d="m65 100-8-62m23 40 51-19M59 108h51M96 51l15-39M62 75 49 59m13 9 8-16m27 20 9-12m2 9 13 5" />
        </g>
      ) : (
        <g transform="rotate(-12 85 65)">
          <path d="M24 30q32-9 60 10 27-19 57-10v73q-31-8-57 8-29-16-60-8Z" fill={ink} fillOpacity=".22" />
          <path d="M29 22q30-7 55 12 26-19 52-12v72q-26-6-52 12-25-18-55-12Z" fill={bg} />
          <path d="M84 34v72m27-81v33l7-6 6 5V23" fill={ink} />
          {[0, 1, 2, 3, 4, 5].map((j) => (
            <path key={j} d={'M39 ' + (38 + j * 9) + 'q19-1 34 7' + (j > 2 ? 'm22 0q14-8 31-7' : '')} />
          ))}
        </g>
      )}
    </svg>
  );
}
