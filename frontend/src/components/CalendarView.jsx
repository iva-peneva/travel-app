import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import interactionPlugin from "@fullcalendar/interaction";
import multiMonthPlugin from "@fullcalendar/multimonth";
import { continentColor, getCountry } from "../countries.js";
import { addDays } from "../dates.js";

export default function CalendarView({ visits, onAdd, onEdit }) {
  const events = visits.map((v) => ({
    id: String(v.id),
    title: v.city ? `${v.city}, ${getCountry(v.country_code).name}` : getCountry(v.country_code).name,
    start: v.start_date,
    end: addDays(v.end_date, 1), // FullCalendar's end date is exclusive
    allDay: true,
    backgroundColor: continentColor(v.country_code),
    borderColor: continentColor(v.country_code),
    extendedProps: { visit: v },
  }));

  return (
    <div className="calendar-panel">
      <p className="muted">Click a day or drag across several days to add a visit. Click a trip to edit it.</p>
      <FullCalendar
        plugins={[dayGridPlugin, interactionPlugin, multiMonthPlugin]}
        initialView="dayGridMonth"
        headerToolbar={{ left: "prev,next today", center: "title", right: "dayGridMonth,multiMonthYear" }}
        buttonText={{ today: "Today", month: "Month", year: "Year" }}
        firstDay={1}
        height="auto"
        events={events}
        selectable
        select={(info) =>
          onAdd({ start_date: info.startStr, end_date: addDays(info.endStr, -1) })
        }
        eventClick={(info) => onEdit(info.event.extendedProps.visit)}
      />
    </div>
  );
}
