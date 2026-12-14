"use strict";

// Convert the venue's wall clock to candidate UTC instants independently of
// the computer's local zone. Check offsets on both sides of a DST transition.
const flyerCalendar = (() => {
  function complete(record) {
    return ["title", "location", "date", "start_time"].every(key =>
      record?.[key]?.trim() && record[key].trim().toLowerCase() !== "none");
  }

  function starts(record, zone) {
    if (!complete(record) || !zone || !/^\d{4}-\d\d-\d\d$/.test(record.date) ||
        !/^\d\d:\d\d$/.test(record.start_time)) return [];
    const local = record.date + "T" + record.start_time + ":00";
    const wall = Date.parse(local + "Z");
    if (!Number.isFinite(wall) || new Date(wall).toISOString().slice(0, 19) !== local) return [];
    const fmt = new Intl.DateTimeFormat("en-US", {
      timeZone: zone, hourCycle: "h23", year: "numeric", month: "2-digit",
      day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit"
    });
    function clock(ms) {
      const parts = Object.fromEntries(fmt.formatToParts(ms).map(p => [p.type, p.value]));
      return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
    }
    const candidates = new Set();
    for (const probe of [wall - 86400000, wall, wall + 86400000]) {
      const utc = wall - (clock(probe) - probe);
      if (clock(utc) === wall && new Date(utc).toISOString().length === 24) candidates.add(utc);
    }
    return [...candidates].sort((a, b) => a - b);
  }

  function escapeText(value) {
    return value.replace(/\\/g, "\\\\").replace(/\r\n?|\n/g, "\\n")
      .replace(/[,;]/g, "\\$&").replace(/[\x00-\x08\x0b-\x1f\x7f]/g, "");
  }

  function fold(line) {
    const encoder = new TextEncoder();
    let length = 0, result = "";
    for (const character of line) {
      const bytes = encoder.encode(character).length;
      if (length + bytes > 75) {
        result += "\r\n ";
        length = 1;
      }
      result += character;
      length += bytes;
    }
    return result;
  }

  function stamp(ms) {
    return new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  }

  function build(record, zone, instant, checked, uid) {
    if (!checked || !starts(record, zone).includes(instant)) {
      throw new Error("Confirm the event details and choose a valid start time.");
    }
    const admission = {yes: "Free", no: "Paid", none: "Not specified"}[record.free];
    const description = "Venue time zone: " + zone + "\nAdmission: " + admission;
    return [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//FlyerSnap//Event Review//EN",
      "BEGIN:VEVENT", "UID:" + uid, "DTSTAMP:" + stamp(Date.now()), "DTSTART:" + stamp(instant),
      "SUMMARY:" + escapeText(record.title), "LOCATION:" + escapeText(record.location),
      "DESCRIPTION:" + escapeText(description), "END:VEVENT", "END:VCALENDAR", ""
    ].map(fold).join("\r\n");
  }
  return {complete, starts, build};
})();

if (typeof module !== "undefined") module.exports = flyerCalendar;
