// The tally already includes the badge weight. Keep the table in seating order.
export function voteSummary(players, tally, tie) {
  const candidates = players.filter(
    (p) => p.alive && !p.immune && (!tie || tie.includes(p.id)),
  );
  const ranked = candidates
    .filter((p) => tally[p.id] > 0)
    .sort((a, b) => tally[b.id] - tally[a.id]);
  const leaders = ranked.filter((p) => tally[p.id] === tally[ranked[0].id]);
  return {
    candidates,
    top: ranked.slice(0, 2),
    tied: leaders.length > 1 ? leaders.length : 0,
  };
}
