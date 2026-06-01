---
name: Generated type shapes
description: Critical return type and param shapes for API hooks in this project — avoid the wrong .doctor/.entries/.medicines/.subscriptions wrappers
---

# Generated type shapes (lib/api-client-react)

**Why:** Orval generates hooks whose return types directly match the server response. Many hooks return flat arrays/objects, NOT nested wrappers. Accessing the wrong shape causes TypeScript errors that are hard to diagnose without reading the generated source.

## Hook return shapes

- `useGetDoctorProfile()` → `Doctor` directly (NOT `{ doctor: Doctor }`)
- `useListPrescriptions()` → `Prescription[]` directly (NOT `{ prescriptions: [], total: N }`)
- `useListMedicines()` → `Medicine[]` directly (NOT `{ medicines: [] }`)
- `useListSubscriptions()` → `Subscription[]` directly (NOT `{ subscriptions: [] }`)
- `useListAllDoctors()` → `DoctorListResponse` which HAS `{ doctors: [], total: N }`
- `useListQueue()` → `QueueResponse` = `{ waiting: [], serving: [], seen: [], skipped: [], totalToday: N }`
- `useGetQueueDisplay()` → `QueueDisplayData` = `{ doctorName, currentSerial: N|null, currentPatientName: string|null, nextPatients: [] }`

## Param shapes

- `ListQueueParams` = `{ doctorId: number (REQUIRED), date?: string }` — doctorId is NOT optional
- `GetQueueDisplayParams` = `{ doctorId: number (REQUIRED) }` — doctorId is NOT optional
- `ListAllDoctorsParams` = `{ status?, page?, limit? }` — NO `search` field
- `ListMedicinesParams` = `{ q?: string, limit?: number }` — uses `q` NOT `search`
- `ListPrescriptionsParams` = `{ doctorId?, patientPhone?, page?, limit? }` — NO `search`

## Mutation shapes

- `useCallNextPatient().mutateAsync({ id: doctorId })` → POST `/api/queue/{id}/call-next`
- `useAddToQueue().mutateAsync({ id: appointmentId })` → POST `/api/appointments/{id}/add-to-queue`
- `useFeatureDoctor().mutateAsync({ id, data: { isFeatured: boolean } })` — field is `isFeatured` NOT `featured`

## Doctor flat fields (NOT nested objects)

- `doctor.departmentName` (NOT `doctor.department?.name`)
- `doctor.specialtyName` (NOT `doctor.specialty?.name`)
- `doctor.locationName` (NOT `doctor.location?.name`)

## AdminStats fields

- `pendingDoctors` (NOT `pendingApprovals`)
- `totalPatients` (NOT `totalDepartments`)
- Fields: `totalDoctors, pendingDoctors, approvedDoctors, totalAppointments, todayAppointments, activeSubscriptions, pendingPayments, totalRevenue, totalPatients`

## PrescriptionInput

- Uses `items: PrescriptionItemInput[]` (NOT `medicines`)
- `PrescriptionItemInput` fields: `medicineName, genericName, strength, dosageForm, dose, mealTiming, duration, instruction` — NO `followUpDate`, NO `frequency`

## AppointmentTrackItem

- Fields: `id, serialNo, status, doctorName, appointmentDate, currentServingSerial?, patientsAhead?`
- Does NOT have: `specialty`, `chamberAddress`, `queuePosition`

**How to apply:** Before writing any new page that calls these hooks, check this file. Before adding a field access like `data.xyz`, grep the generated schemas to confirm the field exists.
