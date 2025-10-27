angular.module('bloodApp', [])
.controller('MainCtrl', ['$http', '$timeout', function($http, $timeout){
  const vm = this;
  vm.view = 'home';
  vm.donors = [];
  vm.receivers = [];
  vm.reviews = [];
  vm.form = { type:'donor' };
  vm.review = {};

  vm.load = function(){
    $http.get('/api/donors').then(r=> {
      vm.donors = r.data;
      refreshMap();
    });
    $http.get('/api/receivers').then(r=> {
      vm.receivers = r.data;
      refreshMap();
    });
    $http.get('/api/reviews').then(r=> vm.reviews = r.data);
  };

  vm.addItem = function(){
    if(!vm.form.name || !vm.form.phone || !vm.form.bloodGroup){
      alert('Please fill name, phone and blood group.');
      return;
    }
    // Age validation for donors (frontend)
    if(vm.form.type === 'donor'){
      const age = parseInt(vm.form.age, 10);
      if(isNaN(age) || age < 18){
        alert('People below 18 years cannot donate blood. Donor must be 18 or older.');
        return;
      }
    }

    const data = {
      name: vm.form.name,
      age: vm.form.age ? parseInt(vm.form.age,10) : null,
      phone: vm.form.phone,
      bloodGroup: vm.form.bloodGroup,
      city: vm.form.city,
      lat: vm.form.lat ? parseFloat(vm.form.lat) : null,
      lng: vm.form.lng ? parseFloat(vm.form.lng) : null,
      notes: vm.form.notes
    };
    const url = vm.form.type === 'donor' ? '/api/donors' : '/api/receivers';
    $http.post(url, data).then(()=>{
      vm.form = { type:'donor' };
      vm.load();
      vm.view = 'home';
    }).catch(err=>{
      if(err && err.data && err.data.error) alert(err.data.error);
      else alert('Error saving. See console.');
    });
  };

  vm.addReview = function(){
    $http.post('/api/reviews', vm.review).then(()=>{
      vm.review = {};
      vm.load();
      vm.view='reviews';
    });
  };

  vm.clearForm = function(){
    vm.form = { type:'donor' };
  };

  // Geolocation
  vm.getMyLocation = function(){
    if(navigator.geolocation){
      navigator.geolocation.getCurrentPosition(function(position){
        $timeout(function(){
          vm.form.lat = position.coords.latitude;
          vm.form.lng = position.coords.longitude;
          alert('Location detected and filled!');
        });
      }, function(){
        alert('Unable to retrieve location. Allow location access or try again.');
      });
    } else {
      alert('Geolocation is not supported by your browser.');
    }
  };

  // Map
  let map, donorLayer, receiverLayer;
  function initMap(){
    map = L.map('map').setView([20.5937,78.9629], 5);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap'
    }).addTo(map);

    donorLayer = L.layerGroup().addTo(map);
    receiverLayer = L.layerGroup().addTo(map);
  }

  function refreshMap(){
    if(!map) return;
    donorLayer.clearLayers();
    receiverLayer.clearLayers();

    vm.donors.forEach(d => {
      if(d.lat && d.lng){
        const marker = L.circleMarker([d.lat, d.lng], {
          color: '#b71c1c',
          radius: 8,
          fillOpacity: 0.9
        }).addTo(donorLayer);
        marker.bindPopup(`<b>${d.name}</b><br/>Blood: ${d.bloodGroup}<br/>${d.city || ''}<br/><a href="tel:${d.phone}">${d.phone}</a>`);
        marker.on('click', ()=> map.setView([d.lat, d.lng], 13));
      }
    });

    vm.receivers.forEach(r => {
      if(r.lat && r.lng){
        const marker = L.circleMarker([r.lat, r.lng], {
          color: '#1565c0',
          radius: 8,
          fillOpacity: 0.9
        }).addTo(receiverLayer);
        marker.bindPopup(`<b>${r.name}</b><br/>Needs: ${r.bloodGroup}<br/>${r.city || ''}<br/><a href="tel:${r.phone}">${r.phone}</a>`);
        marker.on('click', ()=> map.setView([r.lat, r.lng], 13));
      }
    });
  }

  vm.focusOn = function(item){
    if(item.lat && item.lng){
      map.setView([item.lat, item.lng], 13);
    } else {
      alert('No coordinates saved for this person.');
    }
  };

  // init
  $timeout(function(){
    initMap();
    vm.load();
  }, 200);

  // expose refresh to other calls
  window.refreshMap = refreshMap;
}]);
