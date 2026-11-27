const SB = supabase.createClient(
  'https://xnrirwqamsggkfgjeose.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inhucmlyd3FhbXNnZ2tmZ2plb3NlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU3MzM1MDIsImV4cCI6MjExMTMwOTUwMn0.8H7ju5qxg45vM0md9azdr8-3XQHEDkd-XldGJj58QTQ'
);

window.S = {};

const esc = value =>
  String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character]);

function safeUrl(value) {
  try {
    const url = new URL(value);
    
    return url.protocol === 'https:' ? url.href : '';
  } catch {
    return '';
  }
}

async function init() {
  
  const fee = document.getElementById('fee');
  const contact = document.getElementById('ct');
  const events = document.getElementById('ev');
  
  try {
    
    const { data: settings, error: settingsError } =
    await SB.from('settings').select('*');
    
    if (settingsError) throw settingsError;
    
    window.S = Object.fromEntries(
      (settings || []).map(row => [row.key, row.value])
    );
    
    const S = window.S;
    
    if (S.fee && fee) {
      fee.textContent = '$' + S.fee + ' ' + (S.currency || 'USD');
    }
    
    if (contact) {
      
      const email = S.contact_email ?
        `Email: ${esc(S.contact_email)}` :
        '';
      
      const phone = S.support_phone ?
        `Phone: ${esc(S.support_phone)}` :
        '';
      
      contact.innerHTML = [email, phone].filter(Boolean).join(' | ');
      
    }
    
    const today = new Date().toISOString().slice(0, 10);
    
    const { data: eventData, error: eventError } = await SB
      .from('events')
      .select('*')
      .eq('published', true)
      .eq('status', 'verified')
      .gte('event_date', today)
      .order('event_date');
    
    if (eventError) throw eventError;
    
    const eventList = eventData || [];
    
    if (!events) return;
    
    if (!eventList.length) {
      
      events.innerHTML = `
        <div class="event-empty">
          <h3>No upcoming events</h3>
          <p>
            No upcoming events have been confirmed at this time.
            Please check back for updates.
          </p>
        </div>
      `;
      
      return;
    }
    
    events.innerHTML = eventList.map(event => {
      
      const source = safeUrl(event.source_url);
      const image = safeUrl(event.image_url);
      
      const date = new Date(
        event.event_date + 'T12:00:00'
      ).toLocaleDateString(undefined, {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });
      
      return `
        <article class="event-card">

          ${image ? `
            <img
              class="event-image"
              src="${esc(image)}"
              alt="${esc(event.name)}"
              loading="lazy"
            >
          ` : ''}

          <div class="event-card-content">

            <span class="event-date">${esc(date)}</span>

            <h3>${esc(event.name)}</h3>

            <div class="event-meta">
              <p>
                <strong>Venue</strong><br>
                ${esc(event.venue)}
              </p>

              <p>
                <strong>Location</strong><br>
                ${esc(event.city)}, ${esc(event.country)}
              </p>

              ${event.event_time ? `
                <p>
                  <strong>Time</strong><br>
                  ${esc(event.event_time)}
                </p>
              ` : ''}
            </div>

            ${source ? `
              <a
                class="event-link"
                href="${esc(source)}"
                target="_blank"
                rel="noopener noreferrer"
              >
                Official event information
                <span aria-hidden="true">↗</span>
              </a>
            ` : ''}

          </div>

        </article>
      `;
      
    }).join('');
    
  } catch (error) {
    
    console.error('Homepage data loading error:', error);
    
    if (events) {
      events.innerHTML = `
        <div class="event-empty">
          <h3>Events temporarily unavailable</h3>
          <p>
            Please check back later for confirmed event information.
          </p>
        </div>
      `;
    }
    
  }
  
}

document.addEventListener('DOMContentLoaded', init);