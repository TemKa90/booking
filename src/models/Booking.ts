import pool from '../db/connection';

export interface Booking {
  id: number;
  event_id: number;
  user_id: string;
  created_at: Date;
}

export class BookingModel {
  static async create(eventId: number, userId: string): Promise<Booking> {
    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      const existingBooking = await client.query(
          'SELECT id FROM bookings WHERE event_id = \$1 AND user_id = \$2',
          [eventId, userId]
      );

      if (existingBooking.rows.length > 0) {
        throw new Error('Пользователь уже забронировал место на это мероприятие');
      }

      const eventResult = await client.query(
          `SELECT e.total_seats - COUNT(b.id) as available_seats
         FROM events e 
         LEFT JOIN bookings b ON e.id = b.event_id 
         WHERE e.id = \$1 
         GROUP BY e.id, e.total_seats`,
          [eventId]
      );

      const availableSeats = eventResult.rows[0]?.available_seats;

      if (!availableSeats || availableSeats <= 0) {
        throw new Error('Нет свободных мест на мероприятие');
      }

      const result = await client.query(
          'INSERT INTO bookings (event_id, user_id) VALUES (\$1, \$2) RETURNING *',
          [eventId, userId]
      );

      await client.query('COMMIT');
      return result.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  static async findByEventAndUser(eventId: number, userId: string): Promise<Booking | null> {
    const result = await pool.query(
        'SELECT * FROM bookings WHERE event_id = \$1 AND user_id = \$2',
        [eventId, userId]
    );
    return result.rows[0] || null;
  }
}