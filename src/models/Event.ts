import pool from '../db/connection';

export interface Event {
  id: number;
  name: string;
  total_seats: number;
}

export class EventModel {
  static async findById(id: number): Promise<Event | null> {
    const result = await pool.query(
      'SELECT * FROM events WHERE id = \$1',
      [id]
    );
    return result.rows[0] || null;
  }

  static async getAvailableSeats(eventId: number): Promise<number> {
    const result = await pool.query(
      `SELECT e.total_seats - COUNT(b.id) as available_seats
       FROM events e 
       LEFT JOIN bookings b ON e.id = b.event_id 
       WHERE e.id = \$1 
       GROUP BY e.id, e.total_seats`,
      [eventId]
    );
    
    return result.rows[0]?.available_seats || 0;
  }
}
