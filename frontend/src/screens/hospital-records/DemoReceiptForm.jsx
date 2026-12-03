/**
 * 1. 목적
 *    체험용 영수증에 넣을 환자 이름과 진료·예약 날짜를 받는다.
 *
 * 2. 입력
 *    체험 환자 이름과 생성된 영수증 이미지, 미리보기·닫기 동작을 받는다.
 *
 * 3. 주요 기능
 *    이름 입력과 영수증 미리보기를 보여 주고 PNG 다운로드를 제공한다.
 */
import { useState } from 'react'
import { demoReservationSlots } from './demoReceiptImage'
import ModalDialog from '../../shared-components/ModalDialog'

function localToday() {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return [now.getFullYear(), month, day].join('-')
}

function ReservationDates({ label, name, busy }) {
  const [count, setCount] = useState(1)

  return (
    <div className="demo-reservation-dates" role="group" aria-label={label}>
      {Array.from({ length: count }, (_, index) => (
        <label key={index}>
          {label} {index + 1}
          <input type="date" name={name} disabled={busy} />
        </label>
      ))}
      <div className="demo-reservation-actions">
        <button
          type="button"
          className="secondary-button"
          onClick={() => setCount(count + 1)}
          disabled={busy || count === demoReservationSlots}
        >
          + {label} 추가
        </button>
        {count > 1 && (
          <button
            type="button"
            className="secondary-button"
            onClick={() => setCount(count - 1)}
            disabled={busy}
          >
            마지막 줄 삭제
          </button>
        )}
      </div>
    </div>
  )
}

export default function DemoReceiptForm({
  name,
  image,
  setName,
  preview,
  busy,
  error,
  closeModal,
}) {
  const [visitDate, setVisitDate] = useState(localToday)
  if (image) {
    return (
      <ModalDialog
        title="체험용 영수증 미리보기"
        onClose={closeModal}
        className="demo-preview-modal"
      >
        <div className="management-form">
          <div className="demo-preview-image">
            <img src={image} alt="체험용 영수증 미리보기" />
          </div>
          <div className="management-form-actions">
            <button type="button" className="secondary-button" onClick={closeModal}>
              닫기
            </button>
            <a
              className="upload-button demo-download"
              href={image}
              download="MediLog-체험용-영수증.png"
            >
              PNG 내려받기
            </a>
          </div>
        </div>
      </ModalDialog>
    )
  }

  return (
    <ModalDialog title="체험용 영수증 만들기" onClose={closeModal}>
      <form
        className="management-form"
        onSubmit={(event) => {
          event.preventDefault()
          const data = new FormData(event.currentTarget)
          preview({
            visitDate,
            reservationVisits: data.getAll('reservationVisit').filter(Boolean),
            reservationExams: data.getAll('reservationExam').filter(Boolean),
          })
        }}
      >
        <label>
          환자 이름
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="예: 체험환자"
            maxLength={50}
            disabled={busy}
            required
          />
        </label>
        <p className="page-description">실명 대신 별명을 입력해도 됩니다.</p>
        <label>
          해당 진료일
          <input
            type="date"
            value={visitDate}
            onChange={(event) => setVisitDate(event.target.value)}
            required
            disabled={busy}
          />
        </label>
        <p className="page-description">
          예약일은 선택 사항이며 진료·검사 각각 최대 3건을 넣을 수 있습니다.
        </p>
        <ReservationDates label="예약 진료일" name="reservationVisit" busy={busy} />
        <ReservationDates label="예약 검사일" name="reservationExam" busy={busy} />
        {error && (
          <p className="error-message" role="alert">
            {error}
          </p>
        )}
        <div className="management-form-actions">
          <button type="button" className="secondary-button" onClick={closeModal} disabled={busy}>
            취소
          </button>
          <button className="upload-button" type="submit" disabled={busy || !name.trim()}>
            {busy ? '미리보기 만드는 중…' : '영수증 미리보기'}
          </button>
        </div>
      </form>
    </ModalDialog>
  )
}
