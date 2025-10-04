import { Request, Response } from 'express';
import { BookingModel } from '../models/Booking';
import { EventModel } from '../models/Event';

interface ReserveRequest {
  event_id: number;
  user_id: string;
}

export const reserveBooking = async (req: Request, res: Response): Promise<void> => {
  try {
    const { event_id, user_id }: ReserveRequest = req.body;

    if (!event_id || !user_id) {
      res.status(400).json({ 
        error: 'Необходимо указать event_id и user_id'
      });
      return;
    }

    const event = await EventModel.findById(event_id);
    if (!event) {
      res.status(404).json({ 
        error: 'Мероприятие не найдено' 
      });
      return;
    }

    const booking = await BookingModel.create(event_id, user_id);

    res.status(201).json({
      message: 'Место успешно забронировано',
      booking: {
        id: booking.id,
        event_id: booking.event_id,
        user_id: booking.user_id,
        created_at: booking.created_at
      }
    });
  } catch (error: any) {
    if (error.message === 'Пользователь уже забронировал место на это мероприятие') {
      res.status(409).json({ 
        error: error.message 
      });
    } else if (error.message === 'Нет свободных мест на мероприятие') {
      res.status(400).json({ 
        error: error.message 
      });
    } else {
      console.error('Ошибка при бронировании:', error);
      res.status(500).json({ 
        error: 'Внутренняя ошибка сервера' 
      });
    }
  }
};
