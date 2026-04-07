export default function StatsCard({ title, value, icon }) {
  return (
    <div className='card card-premium h-100'>
      <div className='card-body'>
        <div className='d-flex justify-content-between align-items-start'>
          <div>
            <div className='text-secondary'>{title}</div>
            <div className='fs-3 fw-bold mt-2'>{value}</div>
          </div>
          <i className={`bi ${icon} fs-3 text-info`}></i>
        </div>
      </div>
    </div>
  );
}


