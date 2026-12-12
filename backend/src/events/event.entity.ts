import { Check, Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';
import { Event, EventCategory } from './event.model';

@Entity('events')
@Check('"seats_available" >= 0') // last line of defence against overselling
export class EventEntity implements Event {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 30, unique: true })
  code!: string;

  @Column({ type: 'varchar', length: 150 })
  name!: string;

  @Column({ type: 'varchar', length: 150 })
  venue!: string;

  @Index()
  @Column({ type: 'varchar', length: 20 })
  category!: EventCategory;

  @Index()
  @Column({ name: 'starts_at', type: 'timestamptz' })
  startsAt!: Date;

  @Column({ name: 'price_minor', type: 'integer' })
  priceMinor!: number;

  @Column({ name: 'seats_available', type: 'integer' })
  seatsAvailable!: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
