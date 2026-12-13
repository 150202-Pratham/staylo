import { notFound } from "next/navigation";
import { BookingConfirmationClient } from "@/components/BookingConfirmationClient";

export default async function BookingConfirmationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const bookingId = Number(id);
  if (Number.isNaN(bookingId) || bookingId <= 0) {
    notFound();
  }
  return <BookingConfirmationClient bookingId={bookingId} />;
}
