// Weather widget
(function () {
  var weatherCodes = {
    0: 'Ясно', 1: 'Преимущественно ясно', 2: 'Переменная облачность', 3: 'Пасмурно',
    45: 'Туман', 48: 'Изморозь', 51: 'Морось', 53: 'Морось', 55: 'Морось',
    56: 'Ледяная морось', 57: 'Ледяная морось', 61: 'Дождь', 63: 'Дождь', 65: 'Дождь',
    66: 'Ледяной дождь', 67: 'Ледяной дождь', 71: 'Снег', 73: 'Снег', 75: 'Снег',
    77: 'Снежные зёрна', 80: 'Ливень', 81: 'Ливень', 82: 'Ливень',
    85: 'Снегопад', 86: 'Снегопад', 95: 'Гроза', 96: 'Гроза с градом', 99: 'Гроза с градом'
  };

  var widget = document.getElementById('weather-widget');
  if (widget) {
    fetch('https://api.open-meteo.com/v1/forecast?latitude=55.75&longitude=37.62&current_weather=true&timezone=auto')
      .then(function (res) { return res.json(); })
      .then(function (data) {
        var code = data.current_weather.weathercode;
        widget.innerHTML = '<i class="fa fa-cloud"></i> Москва: ' + data.current_weather.temperature + '°C';
      })
      .catch(function () {
        widget.innerHTML = '<i class="fa fa-cloud"></i> Москва: --°C';
      });
  }
})();

// Delete confirmations
(function () {
  document.addEventListener('click', function (e) {
    var target = e.target.closest('[data-confirm]');
    if (target) {
      if (!confirm(target.getAttribute('data-confirm') || 'Вы уверены?')) {
        e.preventDefault();
      }
    }
  });
})();
