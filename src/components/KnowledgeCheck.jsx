import { useState } from 'react'
import { play } from '../lib/sound.js'
import SoundButton from './SoundButton.jsx'

const before = [
  {
    prompt: 'Una librería vende en línea. ¿Qué componente recibe la petición HTTP de compra y la dirige al código que la procesa?',
    choices: ['API Gateway', 'DynamoDB', 'SES'],
    correct: 0,
  },
  {
    prompt: 'La venta aparece en el historial, pero el cliente no recibe el recibo. ¿Qué revisarías primero?',
    choices: ['El alojamiento de la web', 'La escritura en la base de datos', 'El envío del correo'],
    correct: 2,
  },
]

const after = [
  {
    prompt: 'Un teatro abre reservas por internet. ¿Por dónde debería entrar la solicitud HTTP antes de ejecutar la función que asigna las sillas?',
    choices: ['Por S3', 'Por API Gateway', 'Por SES'],
    correct: 1,
    reason: 'API Gateway recibe la petición y puede enviarla a la función que procesa la reserva.',
  },
  {
    prompt: 'Un huésped ya ve su reserva en el portal del hotel. El sistema nunca solicita el envío del correo. ¿Qué conexión investigarías?',
    choices: ['Función de reservas → SES', 'Web → API', 'Función de reservas → base de datos'],
    correct: 0,
    reason: 'La reserva ya está guardada. La función debe solicitar a SES que envíe la confirmación.',
  },
]

const review = [
  {
    prompt: 'Un gimnasio quiere recibir solicitudes HTTP desde su app y dirigirlas a una función. ¿Qué servicio usarías como puerta de entrada?',
    choices: ['DynamoDB', 'CloudFront', 'API Gateway'],
    correct: 2,
    reason: 'API Gateway expone la API que recibe las solicitudes y las dirige a la función.',
  },
  {
    prompt: 'Un curso ya muestra las inscripciones en su base de datos, pero nunca se solicita el correo de bienvenida. ¿Dónde buscarías el fallo?',
    choices: ['En la conexión de la web con la API', 'En la conexión de la función con SES', 'En la escritura de la inscripción'],
    correct: 1,
    reason: 'Si la inscripción quedó guardada, revisa la llamada al servicio de correo desde la función.',
  },
]

export function KnowledgeCheck({ phase, onComplete }) {
  const [answers, setAnswers] = useState([])
  const questions = { before, after, review }[phase]
  const title = { before: 'Antes de diseñar', after: 'Otro negocio, el mismo reto', review: 'Repaso de Paso Firme' }[phase]
  const question = questions[answers.length]
  function choose(index) {
    play('tap')
    const next = [...answers, index === question.correct]
    if (next.length === questions.length) onComplete(next)
    else setAnswers(next)
  }
  return (
    <main className="assessment">
      <section key={answers.length} className="quiz">
        <header>
          <strong>{title} · {answers.length + 1}/{questions.length}</strong>
          <SoundButton />
        </header>
        <h2>{question.prompt}</h2>
        <p>Elige una respuesta. Tus estrellas dependen del diseño.</p>
        {question.choices.map((choice, index) =>
          <button className="btn" key={choice} onClick={() => choose(index)}>{choice}</button>)}
        <button className="btn ghost" onClick={() => choose(-1)}>Aún no lo sé</button>
      </section>
    </main>
  )
}

export function LearningReport({ record, onNext, onExit }) {
  const questions = record.review ? review : after
  const answers = record.review ?? record.answers
  return (
    <main className="assessment">
      <section className="quiz">
        <header><strong>Paso Firme · Tu aprendizaje</strong><SoundButton /></header>
        <h2>Antes {record.before}/2 · Después {record.after}/2</h2>
        {record.review && <h2>Repaso · {record.review.filter(Boolean).length}/2</h2>}
        <p>Evaluaciones: {record.attempts} · Pistas: {record.hints} · Pedidos de prueba: {record.tests}</p>
        {questions.map((item, i) => (
          <p key={item.prompt}><b>{answers[i] ? '✓ Correcto' : 'Para repasar'}</b> · {item.reason}</p>
        ))}
        {onNext && <button className="btn primary" onClick={onNext}>Misión 3 · Clínica Sonrisas →</button>}
        <button className="btn ghost" onClick={onExit}>Volver a misiones</button>
      </section>
    </main>
  )
}
