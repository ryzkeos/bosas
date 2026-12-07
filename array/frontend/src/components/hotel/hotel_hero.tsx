import { Icon } from "@/components/common/icon";
import { APP_TAGLINE } from "@/config/app_config";
import { count_rooms } from "@/shared/utils/room_stats";
import type { HotelInfo, Room } from "@/types/api";

interface HotelHeroProps { settings: HotelInfo["settings"] | undefined; rooms: Room[] }

export function HotelHero({ settings, rooms }: HotelHeroProps) {
  const counts = count_rooms(rooms);
  const place = settings ? [settings.address, settings.city].filter(Boolean).join(", ") : "";
  return (
    <section className="hotel_hero" aria-label="Hotel">
      <div className="hotel_hero_text">
        <span className="hotel_hero_eyebrow">{settings?.city || "Welcome"}</span>
        <h1>{settings?.name || "Hotel Booking"}</h1>
        <p className="hotel_hero_lead">{APP_TAGLINE}</p>
        {settings && (
          <ul className="hotel_hero_meta">
            {place && <li>{place}</li>}
            {settings.contact_number && <li>{settings.contact_number}</li>}
            {settings.check_in_time && <li><Icon name="clock" size={14} />Check-in {settings.check_in_time}</li>}
            {settings.check_out_time && <li><Icon name="clock" size={14} />Check-out {settings.check_out_time}</li>}
          </ul>
        )}
      </div>
      {counts.total > 0 && (
        <div className="hotel_hero_chips" aria-label="Room availability">
          <span className="hero_chip"><strong>{counts.vacant}</strong> available</span>
          <span className="hero_chip"><strong>{counts.occupied}</strong> occupied</span>
          <span className="hero_chip"><strong>{counts.total}</strong> rooms in total</span>
        </div>
      )}
    </section>
  );
}
